<?php

namespace App\Http\Controllers\Web\Reservations;

use App\Domains\Reservations\GuestDocument;
use App\Domains\Reservations\Models\Reservation;
use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

final class GuestDocumentController extends Controller
{
    public function reservation(Reservation $reservation): Response
    {
        Gate::authorize('view', $reservation);

        return Inertia::render('reservations/guest-document', GuestDocument::of($reservation, false));
    }

    public function certificate(Reservation $reservation): Response
    {
        Gate::authorize('view', $reservation);

        return Inertia::render('reservations/guest-document', GuestDocument::of($reservation, true));
    }
}
