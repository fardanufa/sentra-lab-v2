import json
import os
import tempfile
import unittest
import urllib.error

from collector import Collector

SAMPLE = {
    "timestamp": "2026-12-31T00:00:00+00:00",
    "hostname": "akademik.lab.test",
    "method": "GET",
    "path": "/health",
    "status": 200,
    "request_time": 0.01,
    "test_id": "I01-1",
}


class CollectorTests(unittest.TestCase):
    def make_collector(self, directory, post, **extra):
        log_path = os.path.join(directory, "access.log")
        state_path = os.path.join(directory, "state.json")
        collector = Collector(
            agent_id="VM-T01",
            ingest_url="http://127.0.0.1:5000/x",
            token="token",
            files=[(log_path, "akademik.lab.test")],
            state_path=state_path,
            batch_size=1,
            batch_interval=10,
            metrics_interval=0,
            post=post,
            sleep=lambda _: None,
            **extra,
        )
        return collector, log_path, state_path

    def test_tail_sends_event_and_checkpoints(self):
        with tempfile.TemporaryDirectory() as directory:
            sent = []
            collector, log_path, state_path = self.make_collector(
                directory, lambda batch: sent.append(batch) or {"accepted": len(batch)}
            )
            with open(log_path, "w", encoding="utf-8") as handle:
                handle.write(json.dumps(SAMPLE) + "\n")
            self.assertEqual(collector.tick(), 1)
            self.assertEqual(len(sent), 1)
            event = sent[0][0]
            self.assertEqual(event["agent_id"], "VM-T01")
            self.assertEqual(event["source"], "nginx-access")
            self.assertEqual(event["event_at"], SAMPLE["timestamp"])
            with open(state_path, encoding="utf-8") as handle:
                state = json.load(handle)
            self.assertEqual(state[log_path]["offset"], os.path.getsize(log_path))
            self.assertEqual(collector.tick(), 0)
            self.assertEqual(len(sent), 1)

    def test_retry_does_not_advance_checkpoint_until_success(self):
        with tempfile.TemporaryDirectory() as directory:
            attempts = []

            def flaky(batch):
                attempts.append(batch)
                if len(attempts) == 1:
                    raise urllib.error.URLError("api down")
                return {"accepted": len(batch)}

            collector, log_path, state_path = self.make_collector(directory, flaky)
            with open(log_path, "w", encoding="utf-8") as handle:
                handle.write(json.dumps(SAMPLE) + "\n")
            self.assertEqual(collector.tick(), 1)
            self.assertEqual(len(attempts), 2)
            self.assertEqual(attempts[0][0]["event_id"], attempts[1][0]["event_id"])
            with open(state_path, encoding="utf-8") as handle:
                self.assertEqual(json.load(handle)[log_path]["offset"], os.path.getsize(log_path))

    def test_skips_bad_lines_and_continues(self):
        with tempfile.TemporaryDirectory() as directory:
            sent = []
            collector, log_path, _ = self.make_collector(
                directory, lambda batch: sent.append(batch) or {"accepted": len(batch)}
            )
            with open(log_path, "w", encoding="utf-8") as handle:
                handle.write("{bad json\n")
                handle.write(json.dumps(SAMPLE) + "\n")
            self.assertEqual(collector.tick(), 1)
            self.assertEqual(sent[0][0]["method"], "GET")

    def test_partial_line_is_not_consumed_until_newline(self):
        with tempfile.TemporaryDirectory() as directory:
            sent = []
            collector, log_path, _ = self.make_collector(
                directory, lambda batch: sent.append(batch) or {"accepted": len(batch)}
            )
            with open(log_path, "w", encoding="utf-8") as handle:
                handle.write(json.dumps(SAMPLE))
            self.assertEqual(collector.tick(), 0)
            with open(log_path, "a", encoding="utf-8") as handle:
                handle.write("\n")
            self.assertEqual(collector.tick(), 1)
            self.assertEqual(len(sent), 1)

    def test_rotation_resets_offset(self):
        with tempfile.TemporaryDirectory() as directory:
            sent = []
            collector, log_path, _ = self.make_collector(
                directory, lambda batch: sent.append(batch) or {"accepted": len(batch)}
            )
            with open(log_path, "w", encoding="utf-8") as handle:
                handle.write(json.dumps(SAMPLE) + "\n")
            self.assertEqual(collector.tick(), 1)
            os.remove(log_path)
            with open(log_path, "w", encoding="utf-8") as handle:
                second = dict(SAMPLE, test_id="I01-2")
                handle.write(json.dumps(second) + "\n")
            self.assertEqual(collector.tick(), 1)
            self.assertEqual(sent[-1][0]["test_id"], "I01-2")


if __name__ == "__main__":
    unittest.main()
