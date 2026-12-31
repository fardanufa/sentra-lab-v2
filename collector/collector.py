#!/usr/bin/env python3
"""SENTRA LAB log collector: tail Nginx JSON logs, batch, retry, checkpoint."""

import argparse
import hashlib
import json
import os
import ssl
import sys
import time
import urllib.error
import urllib.request
import uuid
from datetime import datetime, timezone

DEFAULT_FILES = {
    "VM-T01": [
        ("/var/log/nginx/akademik.json.log", "akademik.lab.test"),
        ("/var/log/nginx/portal.json.log", "portal.lab.test"),
    ],
    "VM-T02": [
        ("/var/log/nginx/layanan.json.log", "layanan.lab.test"),
    ],
}
REQUIRED_FIELDS = {
    "timestamp",
    "hostname",
    "method",
    "path",
    "status",
    "request_time",
    "test_id",
}


class Collector:
    def __init__(
        self,
        agent_id,
        ingest_url,
        token,
        files,
        state_path,
        batch_size=100,
        batch_interval=10,
        metrics_interval=60,
        timeout=5,
        ca_file=None,
        post=None,
        sleep=time.sleep,
        now=None,
    ):
        self.agent_id = agent_id
        self.ingest_url = ingest_url
        self.token = token
        self.files = files
        self.state_path = state_path
        self.batch_size = max(1, int(batch_size))
        self.batch_interval = max(0.1, float(batch_interval))
        self.metrics_interval = max(0.0, float(metrics_interval))
        self.timeout = timeout
        self.ca_file = ca_file
        self.post = post or self._http_post
        self.sleep = sleep
        self.now = now or (lambda: time.monotonic())
        self.state = self._load_state()
        self.pending = []
        self.last_flush = self.now()
        self.last_metrics = 0.0
        self.backoff = 1.0

    def _load_state(self):
        try:
            with open(self.state_path, "r", encoding="utf-8") as handle:
                data = json.load(handle)
            return data if isinstance(data, dict) else {}
        except (OSError, ValueError):
            return {}

    def _save_state(self):
        directory = os.path.dirname(os.path.abspath(self.state_path))
        os.makedirs(directory, exist_ok=True)
        tmp = f"{self.state_path}.tmp"
        with open(tmp, "w", encoding="utf-8") as handle:
            json.dump(self.state, handle, sort_keys=True)
        os.replace(tmp, self.state_path)

    def _http_post(self, event_batch):
        body = json.dumps(
            {
                "schema_version": 1,
                "batch_id": str(uuid.uuid4()),
                "sent_at": datetime.now(timezone.utc).isoformat(),
                "events": event_batch,
            }
        ).encode()
        context = ssl.create_default_context(cafile=self.ca_file) if self.ingest_url.startswith("https") else None
        request = urllib.request.Request(
            self.ingest_url,
            data=body,
            headers={"Content-Type": "application/json", "X-Agent-Token": self.token},
            method="POST",
        )
        with urllib.request.urlopen(request, timeout=self.timeout, context=context) as response:
            return json.loads(response.read())

    def _send_with_retry(self, event_batch):
        while True:
            try:
                result = self.post(event_batch)
                self.backoff = 1.0
                return result if isinstance(result, dict) else {}
            except (urllib.error.URLError, TimeoutError, OSError, ValueError) as error:
                print(f"[collector] gagal kirim ({error}); retry dalam {self.backoff:.1f}s", file=sys.stderr, flush=True)
                self.sleep(self.backoff)
                self.backoff = min(self.backoff * 2, 30.0)

    def _parse_line(self, line, path, hostname, offset):
        try:
            event = json.loads(line)
        except json.JSONDecodeError as error:
            print(f"[collector] lewati JSON rusak di {path}@{offset}: {error}", file=sys.stderr, flush=True)
            return None
        if not isinstance(event, dict):
            return None
        missing = REQUIRED_FIELDS - event.keys()
        if missing:
            print(f"[collector] lewati field hilang di {path}@{offset}: {sorted(missing)}", file=sys.stderr, flush=True)
            return None
        event_at = event.get("timestamp")
        stable = f"{self.agent_id}:{path}:{offset}:{line.rstrip()}"
        event["event_id"] = hashlib.sha256(stable.encode()).hexdigest()
        event["agent_id"] = self.agent_id
        event["source"] = event.get("source") or "nginx-access"
        event["event_at"] = event_at
        if not event.get("hostname"):
            event["hostname"] = hostname
        return event

    def read_new_lines(self):
        events = []
        for path, hostname in self.files:
            try:
                stat = os.stat(path)
            except OSError:
                continue
            previous = self.state.get(path, {})
            offset = int(previous.get("offset", 0))
            inode = previous.get("inode")
            if inode is not None and inode != stat.st_ino:
                offset = 0
            if stat.st_size < offset:
                offset = 0
            if stat.st_size == offset:
                self.state[path] = {"offset": offset, "inode": stat.st_ino}
                continue
            with open(path, "rb") as handle:
                handle.seek(offset)
                data = handle.read()
            new_offset = offset
            file_events = []
            for raw in data.splitlines(keepends=True):
                line_start = new_offset
                if not raw.endswith(b"\n"):
                    break
                new_offset += len(raw)
                text = raw.decode("utf-8", errors="replace").strip()
                if not text:
                    continue
                event = self._parse_line(text, path, hostname, line_start)
                if event:
                    file_events.append((event, path, new_offset, stat.st_ino))
            if file_events:
                events.extend(file_events)
            else:
                self.state[path] = {"offset": new_offset, "inode": stat.st_ino}
                self._save_state()
        return events

    def flush(self):
        if not self.pending:
            self._save_state()
            return 0
        batch_entries = self.pending[: self.batch_size]
        batch = [entry[0] for entry in batch_entries]
        result = self._send_with_retry(batch)
        for _, path, end_offset, inode in batch_entries:
            self.state[path] = {"offset": end_offset, "inode": inode}
        del self.pending[: len(batch)]
        self._save_state()
        self.last_flush = self.now()
        print(
            f"[collector] {self.agent_id} kirim={len(batch)} accepted={result.get('accepted', '?')}",
            file=sys.stderr,
            flush=True,
        )
        return len(batch)

    def _read_cpu_percent(self):
        try:
            with open("/proc/stat", "r", encoding="utf-8") as handle:
                parts = [int(x) for x in handle.readline().split()[1:]]
            idle = parts[3] + (parts[4] if len(parts) > 4 else 0)
            total = sum(parts)
            previous = self.__dict__.get("_cpu_sample")
            self._cpu_sample = (idle, total)
            if previous and total > previous[1]:
                delta_total = total - previous[1]
                delta_idle = idle - previous[0]
                return round(100.0 * (1 - delta_idle / delta_total), 1)
        except (OSError, ValueError, IndexError):
            pass
        return 0.0

    def _read_mem_percent(self):
        try:
            values = {}
            with open("/proc/meminfo", "r", encoding="utf-8") as handle:
                for line in handle:
                    key, rest = line.split(":", 1)
                    values[key] = int(rest.strip().split()[0])
            total = values.get("MemTotal", 0)
            available = values.get("MemAvailable", 0)
            if total:
                return round(100.0 * (1 - available / total), 1)
        except (OSError, ValueError):
            pass
        return 0.0

    def send_metrics_if_due(self):
        if not self.metrics_interval:
            return 0
        current = self.now()
        if current - self.last_metrics < self.metrics_interval:
            return 0
        timestamp = datetime.now(timezone.utc).isoformat()
        events = []
        seen_hosts = []
        for _, hostname in self.files:
            if hostname in seen_hosts:
                continue
            seen_hosts.append(hostname)
            events.append(
                {
                    "event_id": hashlib.sha256(f"{self.agent_id}:metrics:{hostname}:{timestamp}".encode()).hexdigest(),
                    "timestamp": timestamp,
                    "hostname": hostname,
                    "method": "METRIC",
                    "path": "/metrics",
                    "status": 200,
                    "request_time": 0.0,
                    "test_id": "",
                    "source": "os-metrics",
                    "agent_id": self.agent_id,
                    "event_at": timestamp,
                    "cpu_percent": self._read_cpu_percent(),
                    "mem_percent": self._read_mem_percent(),
                }
            )
        if events:
            self._send_with_retry(events)
        self.last_metrics = current
        return len(events)

    def tick(self):
        new_events = self.read_new_lines()
        if new_events:
            self.pending.extend(new_events)
        sent = 0
        while len(self.pending) >= self.batch_size:
            sent += self.flush()
        if self.pending and self.now() - self.last_flush >= self.batch_interval:
            sent += self.flush()
        self.send_metrics_if_due()
        return sent


def load_config(args):
    agent_id = args.agent_id or os.environ.get("AGENT_ID") or "VM-T01"
    token = os.environ.get("AGENT_TOKEN") or os.environ.get("MOCK_AGENT_TOKEN")
    if not token:
        raise SystemExit("AGENT_TOKEN wajib diatur")
    ingest_url = args.ingest_url or os.environ.get("INGEST_URL") or "http://127.0.0.1:5000/api/ingest/logs"
    state_path = args.state_file or os.environ.get("COLLECTOR_STATE") or "/var/lib/sentra-collector/state.json"
    files = DEFAULT_FILES.get(agent_id)
    if not files:
        raise SystemExit(f"AGENT_ID tidak dikenal: {agent_id}")
    env_files = os.environ.get("COLLECTOR_FILES")
    if env_files:
        parsed = json.loads(env_files)
        files = [(item["path"], item["hostname"]) for item in parsed]
    return {
        "agent_id": agent_id,
        "ingest_url": ingest_url,
        "token": token,
        "files": files,
        "state_path": state_path,
        "batch_size": int(os.environ.get("COLLECTOR_BATCH_SIZE", "100")),
        "batch_interval": float(os.environ.get("COLLECTOR_BATCH_INTERVAL", "10")),
        "metrics_interval": float(os.environ.get("COLLECTOR_METRICS_INTERVAL", "60")),
        "ca_file": os.environ.get("COLLECTOR_CA_FILE"),
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--agent-id")
    parser.add_argument("--ingest-url")
    parser.add_argument("--state-file")
    parser.add_argument("--once", action="store_true")
    args = parser.parse_args()
    config = load_config(args)
    collector = Collector(**config)
    if args.once:
        collector.tick()
        if collector.pending:
            collector.flush()
        return 0
    while True:
        try:
            collector.tick()
            if collector.pending:
                collector.flush()
            time.sleep(0.5)
        except KeyboardInterrupt:
            return 0
        except Exception as error:  # keep tailing; retry handled per send
            print(f"[collector] error siklus: {error}", file=sys.stderr, flush=True)
            time.sleep(2)


if __name__ == "__main__":
    raise SystemExit(main())
