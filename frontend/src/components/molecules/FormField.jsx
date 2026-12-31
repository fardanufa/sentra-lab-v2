import { Input } from '../atoms';

export function FormField({ id, label, error, helper, required = false, ...inputProps }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-medium leading-none text-ink">
        {label}
        {required && <span className="ml-0.5 text-risk-critical">*</span>}
      </label>
      <Input id={id} hasError={Boolean(error)} aria-invalid={Boolean(error)} {...inputProps} />
      {error ? (
        <p role="alert" className="text-xs text-risk-critical">
          {error}
        </p>
      ) : helper ? (
        <p className="text-xs text-ink-muted">{helper}</p>
      ) : null}
    </div>
  );
}
