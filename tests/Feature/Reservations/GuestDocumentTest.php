<?php

use App\Domains\Billing\Actions\RecordAdjustment;
use App\Domains\Billing\Actions\RecordPayment;
use App\Domains\Billing\Models\Folio;
use App\Domains\Reservations\Actions\CreateReservation;
use App\Domains\Tenancy\Enums\OrganizationRole;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Support\BookingForm;

beforeEach(function () {
    config(['inertia.ssr.enabled' => false]);
});

test('guest documents embed the property logo and tolerate a missing logo', function () {
    Storage::fake('local');
    $t = twoTenants();
    $logo = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aGZkAAAAASUVORK5CYII=');
    Storage::disk('local')->put('property-logos/guest-document.png', $logo);
    $reservation = inTenant($t->a->property, function () use ($t) {
        $t->a->property->forceFill(['logo_path' => 'property-logos/guest-document.png'])->save();
        $reservation = app(CreateReservation::class)->handle($t->a->owner, BookingForm::details($t->a->owner));
        app(RecordPayment::class)->handle($t->a->owner, Folio::query()->sole(), ['method' => 'bank_transfer', 'amount' => 5000, 'currency' => 'USD']);

        return $reservation;
    });
    $this->actingAs($t->a->owner)->withSession(['tenancy.organization_id' => $t->a->organization->id, 'tenancy.property_id' => $t->a->property->id]);
    foreach (['reservations.guest-document', 'reservations.payment-certificate'] as $route) {
        $this->get(route($route, $reservation))->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('branding.logo_url', 'data:image/png;base64,'.base64_encode($logo)));
    }
    Storage::disk('local')->delete('property-logos/guest-document.png');
    $this->get(route('reservations.guest-document', $reservation))->assertOk()->assertInertia(fn (Assert $page) => $page->where('branding.logo_url', null));
});

test('guest reservation documents exclude staff notes and unpaid reservations cannot issue certificates', function () {
    $t = twoTenants();
    $reservation = inTenant($t->a->property, fn () => app(CreateReservation::class)->handle($t->a->owner, [...BookingForm::details($t->a->owner), 'special_requests' => 'Private staff information']));
    $this->actingAs($t->a->owner)->withSession(['tenancy.organization_id' => $t->a->organization->id, 'tenancy.property_id' => $t->a->property->id])->get(route('reservations.guest-document', $reservation))->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('reservations/guest-document')
            ->where('certificate', false)->where('reservation.reservation_number', $reservation->reservation_number)
            ->where('reservation.status', 'confirmed')->has('totals', 1))
        ->assertDontSee('Private staff information');
    $this->get(route('reservations.payment-certificate', $reservation))->assertNotFound();
});

test('a deposit permits a certificate with the outstanding stay estimate and refunds reduce the certified amount', function () {
    $t = twoTenants();
    $reservation = inTenant($t->a->property, function () use ($t) {
        $reservation = app(CreateReservation::class)->handle($t->a->owner, BookingForm::details($t->a->owner));
        app(RecordPayment::class)->handle($t->a->owner, Folio::query()->sole(), ['method' => 'bank_transfer', 'amount' => 5000, 'currency' => 'USD']);

        return $reservation;
    });
    $this->actingAs($t->a->owner)->withSession(['tenancy.organization_id' => $t->a->organization->id, 'tenancy.property_id' => $t->a->property->id])->get(route('reservations.payment-certificate', $reservation))->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('reservations/guest-document')->where('certificate', true)
            ->where('totals.0.net_payments', 5000)->where('totals.0.status', 'partially_paid')
            ->where('totals.0.due', fn ($due) => $due > 0));
    inTenant($t->a->property, fn () => app(RecordAdjustment::class)->handle($t->a->owner, Folio::query()->sole(), 'refund', [
        'amount' => 2000, 'reason' => 'Partial refund', 'method' => 'bank_transfer', 'idempotency_key' => 'certificate-refund-1',
    ]));
    $this->get(route('reservations.payment-certificate', $reservation))->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('totals.0.net_payments', 3000)->where('totals.0.refunded', 2000));
    inTenant($t->a->property, fn () => app(RecordAdjustment::class)->handle($t->a->owner, Folio::query()->sole(), 'refund', [
        'amount' => 3000, 'reason' => 'Remaining refund', 'method' => 'bank_transfer', 'idempotency_key' => 'certificate-refund-2',
    ]));
    $this->get(route('reservations.payment-certificate', $reservation))->assertNotFound();
});

test('guest documents enforce reservation permissions and active property isolation', function (string $route) {
    $t = twoTenants();
    $reservation = inTenant($t->a->property, fn () => app(CreateReservation::class)->handle($t->a->owner, BookingForm::details($t->a->owner)));
    $sibling = inTenant($t->a->otherProperty, fn () => app(CreateReservation::class)->handle($t->a->owner, BookingForm::details($t->a->owner)));
    inTenant($t->a->otherProperty, fn () => $sibling->update(['reservation_number' => 'SIBLING-DOCUMENT-1']));
    $this->actingAs($t->a->member(OrganizationRole::Housekeeping))->get(route($route, $reservation))->assertForbidden();
    $this->actingAs($t->a->owner)->withSession(['tenancy.organization_id' => $t->a->organization->id, 'tenancy.property_id' => $t->a->property->id])
        ->get(route($route, $sibling))->assertNotFound();
})->with(['reservations.guest-document', 'reservations.payment-certificate']);
