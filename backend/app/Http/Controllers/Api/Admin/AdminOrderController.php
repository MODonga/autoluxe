<?php
namespace App\Http\Controllers\Api\Admin;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminOrderController extends Controller
{
    public function index(Request $request)
    {
        $q = Order::with('car.brand', 'user')->latest();
        if ($request->filled('status')) {
            $q->where('status', $request->string('status'));
        }

        return OrderResource::collection($q->paginate(25));
    }

    public function show(Order $order)
    {
        return new OrderResource($order->load('car.brand', 'payments', 'events', 'user'));
    }

    public function transition(Request $request, Order $order, OrderService $svc)
    {
        $v = $request->validate(['status' => ['required', Rule::enum(OrderStatus::class)->only([OrderStatus::Completed, OrderStatus::Refunded])]]);
        $order = $svc->adminTransition($order, OrderStatus::from($v['status']), $request->user()->id);

        return new OrderResource($order->load('car.brand', 'payments', 'events', 'user'));
    }
}
