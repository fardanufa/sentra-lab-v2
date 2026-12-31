export function Card({ className = '', interactive = false, children, ...props }) {
  return (
    <section
      className={`surface-card ${interactive ? 'surface-card-interactive' : ''} ${className}`}
      {...props}
    >
      {children}
    </section>
  );
}

export function CardHeader({ className = '', children, ...props }) {
  return (
    <div className={`px-5 pt-5 pb-1 ${className}`} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ className = '', children, ...props }) {
  return (
    <h2
      className={`text-[15px] font-bold leading-snug tracking-[-0.015em] text-ink ${className}`}
      {...props}
    >
      {children}
    </h2>
  );
}

export function CardDescription({ className = '', children, ...props }) {
  return (
    <p className={`mt-0.5 text-[12.5px] font-medium text-ink-muted ${className}`} {...props}>
      {children}
    </p>
  );
}

export function CardContent({ className = '', children, ...props }) {
  return (
    <div className={`px-5 pt-3 pb-5 ${className}`} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({ className = '', children, ...props }) {
  return (
    <div
      className={`flex items-center border-t border-line-subtle px-5 py-3 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
