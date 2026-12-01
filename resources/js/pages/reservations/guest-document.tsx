import { Head, Link } from '@inertiajs/react';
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
    totals: FolioTotal[];
};

export default function GuestDocument({
    certificate,
    issuedOn,
    reservation,
    property,
    totals,
}: Props) {
    const title = certificate ? 'Payment certificate' : 'Reservation details';

    return (
        <>
            <Head title={`${title} ${reservation.reservation_number}`}>
                <style media="print">
                    {'@page { size: A4; margin: 12mm; }'}
                </style>
            </Head>
            <div className="receipt-print flex max-w-[960px] min-w-0 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center gap-3 print:hidden">
                    <Button variant="outline" asChild>
                        <Link href={show(reservation.reservation_number)}>
                            Back to reservation
                        </Link>
                    </Button>
                    <Button onClick={() => window.print()}>
                        Print / Save as PDF
                    </Button>
                    <p className="text-sm text-muted-foreground">
                        Choose Save as PDF in the print dialog to download a
                        copy for the guest.
                    </p>
                </div>
                <header className="space-y-2 border-b pb-4">
                    <h1 className="text-2xl font-semibold">{title}</h1>
                    <h2 className="text-lg font-semibold">{property.name}</h2>
                    <p>
                        {[property.address_line, property.city]
                            .filter(Boolean)
                            .join(', ')}
                    </p>
                    <p>
                        {[property.phone, property.email]
                            .filter(Boolean)
                            .join(' · ')}
                    </p>
                    <p className="text-sm">
                        {certificate
                            ? 'NON-FISCAL PAYMENT CERTIFICATE'
                            : 'This document is not a fiscal receipt.'}
                    </p>
                </header>
                <dl className="grid gap-4 sm:grid-cols-2">
                    {(
                        [
                            ['Guest', reservation.guest],
                            [
                                'Reservation',
                                <Identifier
                                    key="number"
                                    value={reservation.reservation_number}
                                />,
                            ],
                            [
                                'Reservation status',
                                reservation.status.replaceAll('_', ' '),
                            ],
                            ['Issued on', formatDate(issuedOn, 'UTC')],
                            ['Arrival', formatDate(reservation.arrival, 'UTC')],
                            [
                                'Departure',
                                formatDate(reservation.departure, 'UTC'),
                            ],
                            ['Room type', reservation.room_type],
                            [
                                'Meal plan',
                                reservation.meal_plan.replaceAll('-', ' '),
                            ],
                            ['Nights', reservation.nights],
                            [
                                'Guests',
                                `${reservation.adults} adults, ${reservation.children} children`,
                            ],
                        ] as [string, React.ReactNode][]
                    ).map(([label, value]) => (
                        <div key={label}>
                            <dt className="text-sm text-muted-foreground">
                                {label}
                            </dt>
                            <dd className="wrap-anywhere">{value}</dd>
                        </div>
                    ))}
                </dl>
                {certificate && (
                    <p>
                        This certifies the payments and deposits recorded for
                        this reservation, less refunds and corrections, as of
                        the issue date.
                    </p>
                )}
                {totals.map((total) => (
                    <section key={total.currency} className="space-y-3">
                        <h2 className="text-lg font-semibold">
                            {total.currency}
                        </h2>
                        <Table
                            aria-label={`${total.currency} reservation amounts`}
                        >
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Description</TableHead>
                                    <TableHead numeric>Amount</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {[
                                    ['Posted charges', total.charges],
                                    [
                                        'Unposted stay estimate',
                                        total.estimate?.amount ?? 0,
                                    ],
                                    ['Payments and deposits', total.paid],
                                    ['Refunds', total.refunded],
                                    [
                                        'Net payment received',
                                        total.net_payments,
                                    ],
                                    ...(total.written_off !== 0
                                        ? [
                                              [
                                                  'Written off (not a payment)',
                                                  total.written_off,
                                              ] as const,
                                          ]
                                        : []),
                                    [
                                        total.due < 0
                                            ? 'Credit'
                                            : 'Remaining amount (including estimate)',
                                        Math.abs(total.due),
                                    ],
                                ].map(([label, amount]) => (
                                    <TableRow key={String(label)}>
                                        <TableCell>{label}</TableCell>
                                        <TableCell numeric>
                                            {formatMoney(
                                                Number(amount),
                                                total.currency,
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </section>
                ))}
                <p className="text-sm text-muted-foreground">
                    Amounts are shown separately for each currency. Unposted
                    charges are estimates and may change. This document reflects
                    the reservation at the time it is generated.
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
