<?php

namespace App\Domains\Reservations;

use App\Domains\Billing\FolioSummary;
use App\Domains\Reservations\Models\Reservation;
use App\Domains\Tenancy\Models\Property;

final class GuestDocument
{
    /** @return array<string, mixed> */
    public static function of(Reservation $reservation, bool $certificate): array
    {
        $totals = FolioSummary::totals($reservation);
        abort_if($certificate && ! collect($totals)->contains(fn (array $total) => $total['net_payments'] > 0), 404);
        $property = Property::query()->findOrFail($reservation->property_id);

        return [
            'certificate' => $certificate,
            'issuedOn' => now($property->timezone)->toDateString(),
            'reservation' => [...$reservation->stay(), ...$reservation->only(['adults', 'children', 'status', 'meal_plan'])],
            'property' => $property->only(['name', 'address_line', 'city', 'phone', 'email']),
            'branding' => ['logo_url' => $property->branding()['logo_url']],
            'totals' => $totals,
        ];
    }
}
