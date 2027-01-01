const MARKS = {
  visa: { name: 'Visa', file: 'visa.svg', badge: false },
  mastercard: { name: 'Mastercard', file: 'mastercard.svg', badge: false },
  amex: { name: 'American Express', file: 'amex.svg', badge: true },
  klarna: { name: 'Klarna', file: 'klarna.svg', badge: true },
  clearpay: { name: 'Clearpay', file: 'clearpay.svg', badge: true },
} as const;

export type PaymentMark = keyof typeof MARKS;

const ALL: PaymentMark[] = ['visa', 'mastercard', 'klarna', 'clearpay'];

/** The payment brands' own logos. Badges already have a background, the rest sit on white. */
export function PaymentMarks({ marks = ALL, className = '' }: { marks?: PaymentMark[]; className?: string }) {
  return (
    <ul aria-label="Accepted payment methods" className={`flex flex-wrap items-center gap-2 ${className}`}>
      {marks.map((id) => {
        const { name, file, badge } = MARKS[id];
        return (
          <li
            key={id}
            className={badge ? 'h-7' : 'flex h-7 w-11 items-center justify-center rounded bg-white px-1 py-[3px]'}
          >
            <img
              src={`/src/assets/images/payments/${file}`}
              alt={name}
              loading="lazy"
              className={badge ? 'h-7 w-auto' : 'max-h-full max-w-full'}
            />
          </li>
        );
      })}
    </ul>
  );
}
