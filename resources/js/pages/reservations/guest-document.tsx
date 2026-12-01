import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Identifier } from '@/components/ui/identifier';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import type { FolioTotal } from '@/features/billing/folio-summary';
import { formatDate } from '@/features/platform/format';
import { formatMoney } from '@/lib/utils';
import { index, show } from '@/routes/reservations';
import type { StatementProps } from './statement';

type Props = {
    certificate: boolean;
    issuedOn: string;
    reservation: StatementProps['reservation'] & {
        status: string;
        meal_plan: string;
    };
    property: StatementProps['property'];
    branding: { logo_url: string | null };
    totals: FolioTotal[];
};

const labelClass =
    'text-xs font-medium tracking-[0.1em] text-muted-foreground uppercase';
function readable(value: string) {
    const text = value.replaceAll('_', ' ').replaceAll('-', ' ');
    return text.charAt(0).toUpperCase() + text.slice(1);
}

function AmountSummary({
    total,
    certificate,
}: {
    total: FolioTotal;
    certificate: boolean;
}) {
    const estimate = total.estimate?.amount ?? 0;
    const rows: [string, number][] = [
        ['Charges to date', total.charges],
        ...(estimate !== 0
            ? [['Remaining stay estimate', estimate] as [string, number]]
            : []),
        ['Payments & deposits', total.paid],
        ...(total.refunded !== 0
            ? [['Refunds', total.refunded] as [string, number]]
            : []),
        ...(total.written_off !== 0
            ? [
                  ['Amount written off (not a payment)', total.written_off] as [
                      string,
                      number,
                  ],
              ]
            : []),
    ];
    return (
        <section className="guest-document-amounts break-inside-avoid space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold">
                    {total.currency} summary
                </h3>
                <span className="text-xs text-muted-foreground">
                    All amounts in {total.currency}
                </span>
            </div>
            <div className="grid gap-5 border-y border-border bg-muted/30 px-5 py-5 sm:grid-cols-2 print:grid-cols-2">
                <div className="space-y-2">
                    <p className={labelClass}>
                        {certificate ? 'Net payment received' : 'Stay total'}
                    </p>
                    <p className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl print:text-2xl">
                        {formatMoney(
                            certificate
                                ? total.net_payments
                                : total.charges + estimate,
                            total.currency,
                        )}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        {certificate
                            ? 'Payments and deposits, less refunds'
                            : estimate !== 0
                              ? 'Includes estimated remaining charges'
                              : 'Total recorded charges'}
                    </p>
                </div>
                <div className="space-y-2 sm:border-l sm:border-border sm:pl-5 print:border-l print:pl-5">
                    <p className={labelClass}>
                        {total.due < 0 ? 'Credit balance' : 'Amount remaining'}
                    </p>
                    <p className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl print:text-2xl">
                        {formatMoney(Math.abs(total.due), total.currency)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        {total.due < 0
                            ? 'Credit held on this reservation'
                            : estimate !== 0
                              ? 'Includes estimated remaining charges'
                              : total.due === 0
                                ? 'No outstanding balance'
                                : 'Outstanding on this reservation'}
                    </p>
                </div>
            </div>
            <Table aria-label={`${total.currency} amount breakdown`}>
                <TableHeader>
                    <TableRow>
                        <TableHead>Description</TableHead>
                        <TableHead numeric>Amount</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {rows.map(([label, amount]) => (
                        <TableRow key={label}>
                            <TableCell>{label}</TableCell>
                            <TableCell numeric>
                                {formatMoney(amount, total.currency)}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </section>
    );
}

export default function GuestDocument({
    certificate,
    issuedOn,
    reservation,
    property,
    branding,
    totals,
}: Props) {
    const title = certificate ? 'Payment certificate' : 'Reservation details';
    const contacts = [property.phone, property.email].filter(Boolean);
    const hasEstimate = totals.some(
        (total) => (total.estimate?.amount ?? 0) !== 0,
    );
    return (
        <>
            <Head title={`${title} - ${reservation.reservation_number}`}>
                <style media="print">{`@page { size: A4; margin: 14mm; }
                    .guest-document { border: 0 !important; padding: 0 !important; font-size: 10pt; }
                    .guest-document h1 { font-size: 26pt; }
                    .guest-document table th, .guest-document table td { padding-top: 6px; padding-bottom: 6px; }
                    .guest-document-amounts { break-inside: avoid; }
                    .guest-document-logo { max-height: 18mm; filter: grayscale(1); }
                    .guest-document > header { padding-bottom: 16px; }
                `}</style>
            </Head>
            <div className="min-w-0 space-y-5 p-4 md:p-6 print:space-y-0 print:p-0">
                <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
                    <Button variant="ghost" asChild>
                        <Link href={show(reservation.reservation_number)}>
                            <ArrowLeft aria-hidden="true" />
                            Back to reservation
                        </Link>
                    </Button>
                    <div className="flex flex-wrap items-center gap-3">
                        <span className="text-xs text-muted-foreground">
                            A4 document
                        </span>
                        <Button onClick={() => window.print()}>
                            <Printer aria-hidden="true" />
                            Print / Save as PDF
                        </Button>
                    </div>
                </div>
                <article
                    aria-label={title}
                    className="guest-document receipt-print mx-auto w-full max-w-[850px] space-y-8 border border-border bg-card p-6 text-card-foreground shadow-panel sm:p-10 print:space-y-4 print:shadow-none"
                >
                    <header className="flex flex-col justify-between gap-5 border-b-2 border-foreground pb-6 sm:flex-row print:flex-row">
                        <div className="min-w-0 space-y-2">
                            {branding.logo_url && (
                                <img
                                    src={branding.logo_url}
                                    alt={`${property.name} logo`}
                                    className="guest-document-logo mb-4 h-auto max-h-20 w-auto max-w-[200px] object-contain object-left"
                                    decoding="sync"
                                />
                            )}
                            <p className="text-xl leading-tight font-semibold tracking-tight wrap-anywhere sm:text-2xl">
                                {property.name}
                            </p>
                            {(property.address_line || property.city) && (
                                <p className="max-w-sm text-sm text-muted-foreground">
                                    {[property.address_line, property.city]
                                        .filter(Boolean)
                                        .join(', ')}
                                </p>
                            )}
                            {contacts.length > 0 && (
                                <div className="space-y-1 text-xs text-muted-foreground">
                                    {contacts.map((contact) => (
                                        <p
                                            key={contact}
                                            className="wrap-anywhere"
                                        >
                                            {contact}
                                        </p>
                                    ))}
                                </div>
                            )}
                        </div>
                        <dl className="min-w-0 space-y-3 border-l-2 border-border pl-4 sm:max-w-[40%] sm:self-end sm:border-l-0 sm:pl-0 sm:text-right print:max-w-[40%] print:self-end print:border-l-0 print:pl-0 print:text-right">
                            <div>
                                <dt className={labelClass}>
                                    Reservation number
                                </dt>
                                <dd className="mt-1 wrap-anywhere">
                                    <Identifier
                                        value={reservation.reservation_number}
                                    />
                                </dd>
                            </div>
                            <div>
                                <dt className={labelClass}>Date issued</dt>
                                <dd className="mt-1 text-sm">
                                    {formatDate(issuedOn, 'UTC')}
                                </dd>
                            </div>
                        </dl>
                    </header>
                    <section className="space-y-3">
                        <p className={labelClass}>
                            {certificate
                                ? 'Acknowledgement of payment'
                                : 'Your stay at a glance'}
                        </p>
                        <h1 className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
                            {title}
                        </h1>
                        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
                            {certificate
                                ? 'Issued in acknowledgement of payments and deposits received for the stay below.'
                                : 'Your stay details and payment summary. Please retain this document for your records.'}
                        </p>
                    </section>
                    <section className="break-inside-avoid space-y-5 print:space-y-3">
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end print:flex-row">
                            <div>
                                <h2 className={labelClass}>Prepared for</h2>
                                <p className="mt-1 text-xl font-semibold wrap-anywhere">
                                    {reservation.guest}
                                </p>
                            </div>
                            <div className="text-sm">
                                <span className="text-muted-foreground">
                                    Reservation status
                                </span>
                                <p className="mt-1 font-medium sm:text-right print:text-right">
                                    {readable(reservation.status)}
                                </p>
                            </div>
                        </div>
                        <dl className="grid grid-cols-2 gap-5 border-y border-border py-5 sm:grid-cols-[1fr_1fr_auto] print:grid-cols-[1fr_1fr_auto] print:py-3">
                            <div>
                                <dt className={labelClass}>Arrival</dt>
                                <dd className="mt-2 text-lg font-semibold">
                                    {formatDate(reservation.arrival, 'UTC')}
                                </dd>
                            </div>
                            <div>
                                <dt className={labelClass}>Departure</dt>
                                <dd className="mt-2 text-lg font-semibold">
                                    {formatDate(reservation.departure, 'UTC')}
                                </dd>
                            </div>
                            <div>
                                <dt className={labelClass}>Duration</dt>
                                <dd className="mt-2 text-lg font-semibold">
                                    {reservation.nights}{' '}
                                    {reservation.nights === 1
                                        ? 'night'
                                        : 'nights'}
                                </dd>
                            </div>
                        </dl>
                        <dl className="grid gap-4 sm:grid-cols-3 print:grid-cols-3">
                            <div>
                                <dt className={labelClass}>Accommodation</dt>
                                <dd className="mt-2 text-sm font-medium">
                                    {reservation.room_type}
                                </dd>
                            </div>
                            <div>
                                <dt className={labelClass}>Guests</dt>
                                <dd className="mt-2 text-sm font-medium">
                                    {reservation.adults}{' '}
                                    {reservation.adults === 1
                                        ? 'adult'
                                        : 'adults'}
                                    {reservation.children > 0 &&
                                        `, ${reservation.children} ${reservation.children === 1 ? 'child' : 'children'}`}
                                </dd>
                            </div>
                            <div>
                                <dt className={labelClass}>Meal plan</dt>
                                <dd className="mt-2 text-sm font-medium">
                                    {readable(reservation.meal_plan)}
                                </dd>
                            </div>
                        </dl>
                    </section>
                    {totals.length > 0 && (
                        <section className="space-y-5 print:space-y-3">
                            <h2 className="text-lg font-semibold">
                                {certificate
                                    ? 'Payment acknowledgement'
                                    : 'Reservation summary'}
                            </h2>
                            {totals.map((total) => (
                                <AmountSummary
                                    key={total.currency}
                                    total={total}
                                    certificate={certificate}
                                />
                            ))}
                        </section>
                    )}
                    <footer className="break-inside-avoid space-y-4 border-t-2 border-foreground pt-5 print:space-y-2 print:pt-3">
                        <div className="space-y-2 text-xs leading-relaxed text-muted-foreground">
                            <p className="font-semibold text-foreground">
                                {certificate
                                    ? 'Non-fiscal payment certificate'
                                    : 'Guest reservation document'}
                                . This is not a fiscal receipt.
                            </p>
                            {hasEstimate && (
                                <p>
                                    Remaining stay charges are estimates and may
                                    change. The final amount reflects the
                                    services used and applicable taxes.
                                </p>
                            )}
                            <p>
                                Information is current as of{' '}
                                {formatDate(issuedOn, 'UTC')}.
                                {totals.length > 1 &&
                                    ' Each currency is shown separately; amounts are not combined.'}
                            </p>
                        </div>
                        <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
                            <p>
                                For assistance with your reservation, please
                                contact the property.
                            </p>
                            <Identifier
                                value={reservation.reservation_number}
                            />
                        </div>
                    </footer>
                </article>
                <p className="text-center text-xs text-muted-foreground print:hidden">
                    To download, choose Save as PDF in your browser's print
                    dialog.
                </p>
            </div>
        </>
    );
}
GuestDocument.layout = ({ reservation, certificate }: Props) => ({
    breadcrumbs: [
        { title: 'Reservations', href: index() },
        {
            title: reservation.reservation_number,
            href: show(reservation.reservation_number),
        },
        {
            title: certificate ? 'Payment certificate' : 'Reservation details',
            href: '#',
        },
    ],
});
