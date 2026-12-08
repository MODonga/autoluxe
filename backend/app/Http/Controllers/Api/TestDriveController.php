<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\TestDriveRequest;
use App\Models\Car;
use App\Models\TestDrive;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class TestDriveController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $rows = TestDrive::with('car.brand')->where('user_id', $request->user()->id)->orderByDesc('scheduled_at')->get();

        return response()->json(['data' => $rows->map(fn ($t) => [
            'id' => $t->id, 'status' => $t->status, 'scheduled_at' => $t->scheduled_at->toIso8601String(),
            'car' => ['slug' => $t->car->slug, 'title' => $t->car->title],
        ])]);
    }

    public function store(TestDriveRequest $request): JsonResponse
    {
        /** @var Car $car */
        $car = Car::published()->findOrFail($request->car_id);
        $at = Carbon::parse($request->scheduled_at)->second(0)->minute((int) (floor(Carbon::parse($request->scheduled_at)->minute / 30) * 30));

        // Showroom hours 09:00-18:00 (Cairo/ business tz from config), Mon-Sat.
        $local = $at->copy()->setTimezone(config('app.timezone'));
        if ($local->isSunday() || $local->hour < 9 || $local->hour >= 18) {
            return response()->json(['message' => 'Test drives run Monday to Saturday, 09:00 to 18:00.', 'code' => 'outside_hours'], 422);
        }

        try {
            $td = TestDrive::create([
                'user_id' => $request->user()->id, 'car_id' => $car->id,
                'scheduled_at' => $at, 'note' => $request->note,
            ]);
        } catch (UniqueConstraintViolationException) {
            return response()->json(['message' => 'That time slot is already booked for this car.', 'code' => 'slot_taken'], 409);
        }

        return response()->json(['id' => $td->id, 'status' => $td->status, 'scheduled_at' => $at->toIso8601String()], 201);
    }

    public function slots(Request $request, Car $car): JsonResponse
    {
        $request->validate(['date' => ['required', 'date_format:Y-m-d', 'after_or_equal:today']]);
        $day = Carbon::parse($request->date, config('app.timezone'));
        if ($day->isSunday()) {
            return response()->json(['slots' => []]);
        }
        $taken = TestDrive::where('car_id', $car->id)->whereBetween('scheduled_at', [$day->copy()->startOfDay()->utc(), $day->copy()->endOfDay()->utc()])
            ->pluck('scheduled_at')->map(fn ($d) => $d->copy()->setTimezone(config('app.timezone'))->format('H:i'))->all();

        $slots = [];
        for ($t = $day->copy()->setTime(9, 0); $t->hour < 18; $t->addMinutes(30)) {
            if ($t->isFuture() && ! in_array($t->format('H:i'), $taken, true)) {
                $slots[] = $t->toIso8601String();
            }
        }

        return response()->json(['slots' => $slots]);
    }
}
