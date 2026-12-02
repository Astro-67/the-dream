<?php

use App\Http\Controllers\Web\FrontDesk\AddGuestController;
use App\Http\Controllers\Web\FrontDesk\CheckInController;
use App\Http\Controllers\Web\FrontDesk\CheckOutController;
use App\Http\Controllers\Web\FrontDesk\DepartEarlyController;
use App\Http\Controllers\Web\FrontDesk\ExtendStayController;
use App\Http\Controllers\Web\FrontDesk\GuestLeavesController;
use App\Http\Controllers\Web\FrontDesk\RoomMoveController;
use App\Http\Controllers\Web\Reservations\AmendReservationController;
use App\Http\Controllers\Web\Reservations\AvailabilityController;
use App\Http\Controllers\Web\Reservations\CancelReservationController;
use App\Http\Controllers\Web\Reservations\GuestDocumentController;
use App\Http\Controllers\Web\Reservations\PayingInstitutionController;
use App\Http\Controllers\Web\Reservations\ReservationController;
use App\Http\Controllers\Web\Reservations\ReservationListController;
use App\Http\Controllers\Web\Reservations\RoomAssignmentController;
use App\Http\Controllers\Web\Reservations\VoidReservationController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'tenant'])->group(function () {
    Route::get('reservations', ReservationListController::class)->name('reservations.index');
    Route::get('reservations/availability', AvailabilityController::class)->name('reservations.availability');
    Route::get('reservations/create', [ReservationController::class, 'create'])->name('reservations.create');
    Route::get('reservations/{reservation:reservation_number}/amend-preview', [AmendReservationController::class, 'preview'])->name('reservations.amend-preview');
    Route::patch('reservations/{reservation:reservation_number}/amend', AmendReservationController::class)->middleware('property.intent')->name('reservations.amend');
    Route::patch('reservations/{reservation:reservation_number}/paying-institution', PayingInstitutionController::class)->middleware('property.intent')->name('reservations.paying-institution');
    Route::post('reservations', [ReservationController::class, 'store'])->middleware('property.intent')->name('reservations.store');
    Route::patch('reservations/{reservation:reservation_number}/room-assignment', RoomAssignmentController::class)->middleware('property.intent')->name('reservations.room-assignment');
    Route::post('reservations/{reservation:reservation_number}/void', VoidReservationController::class)->middleware('property.intent')->name('reservations.void');
    Route::post('reservations/{reservation:reservation_number}/cancel', CancelReservationController::class)->middleware('property.intent')->name('reservations.cancel');
    Route::post('reservations/{reservation:reservation_number}/check-in', CheckInController::class)->middleware('property.intent')->name('reservations.check-in');
    Route::post('reservations/{reservation:reservation_number}/check-out', CheckOutController::class)->middleware('property.intent')->name('reservations.check-out');
    Route::post('reservations/{reservation:reservation_number}/room-move', RoomMoveController::class)->middleware('property.intent')->name('reservations.room-move');
    Route::post('reservations/{reservation:reservation_number}/add-guest', AddGuestController::class)->middleware('property.intent')->name('reservations.add-guest');
    Route::post('reservations/{reservation:reservation_number}/guest-leaves', GuestLeavesController::class)->middleware('property.intent')->name('reservations.guest-leaves');
    Route::post('reservations/{reservation:reservation_number}/extend', ExtendStayController::class)->middleware('property.intent')->name('reservations.extend');
    Route::post('reservations/{reservation:reservation_number}/depart-early', DepartEarlyController::class)->middleware('property.intent')->name('reservations.depart-early');
    Route::get('reservations/{reservation:reservation_number}/statement', [ReservationController::class, 'statement'])->name('reservations.statement');
    Route::get('reservations/{reservation:reservation_number}/guest-document', [GuestDocumentController::class, 'reservation'])->name('reservations.guest-document');
    Route::get('reservations/{reservation:reservation_number}/payment-certificate', [GuestDocumentController::class, 'certificate'])->name('reservations.payment-certificate');
    Route::get('reservations/{reservation:reservation_number}/group-statement', [ReservationController::class, 'groupStatement'])->name('reservations.group-statement');
    Route::get('reservations/{reservation:reservation_number}', [ReservationController::class, 'show'])->name('reservations.show');
});
