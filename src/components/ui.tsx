import type { ComponentProps, ReactNode } from 'react'

// A pincelada: começa reta, na cutícula, e termina redonda. É a forma de tudo que se aciona ou se escolhe.
const base = 'stroke-shape inline-flex min-h-13 items-center justify-center gap-2.5 pr-8 pl-6 text-lg leading-tight font-semibold transition-[background-color,color,opacity,transform] duration-200 ease-soft active:scale-[0.98]'
const variants = {
  primary: 'bg-deep text-on-deep hover:bg-deep-hover',
  light: 'bg-on-deep text-deep hover:bg-champagne',
  outline: 'border border-line text-ink hover:border-ink',
}
type Variant = keyof typeof variants

export function Button({ variant = 'primary', className = '', ...props }: ComponentProps<'button'> & { variant?: Variant }) {
  return <button type="button" className={`${base} ${variants[variant]} ${className}`} {...props} />
}

export function LinkButton({ variant = 'primary', className = '', external = false, ...props }: ComponentProps<'a'> & { variant?: Variant; external?: boolean }) {
  return <a className={`${base} ${variants[variant]} ${className}`} {...(external && { target: '_blank', rel: 'noopener noreferrer' })} {...props} />
}

export function Notice({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div role="status" className="max-w-2xl">
      <h2 className="text-5xl leading-none sm:text-7xl">{title}</h2>
      <p className="mt-5 text-xl text-muted">{children}</p>
      {action && <div className="mt-8">{action}</div>}
    </div>
  )
}
