<?php
namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Car;
use App\Models\Inquiry;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $revenue = Order::whereIn('status', ['paid', 'completed'])->sum('deposit_cents');
        $sales = Order::where('status', 'completed')->sum('total_cents');

        return response()->json([
            'cars' => [
                'available' => Car::where('status', 'available')->count(),
                'reserved' => Car::where('status', 'reserved')->count(),
                'sold' => Car::where('status', 'sold')->count(),
            ],
            'orders' => Order::select('status', DB::raw('count(*) as count'))->groupBy('status')->pluck('count', 'status'),
            'deposits_cents' => (int) $revenue,
            'completed_sales_cents' => (int) $sales,
            'open_inquiries' => Inquiry::where('status', 'new')->count(),
            'inventory_value_cents' => (int) Car::where('status', 'available')->sum('price_cents'),
        ]);
    }
}
