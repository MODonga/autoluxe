<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CheckoutRequest;
use App\Http\Requests\PayRequest;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\OrderService;
use App\Services\PaymentDeclined;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class OrderController extends Controller
{
    public function __construct(private OrderService $orders) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return OrderResource::collection(
            $request->user()->orders()->with('car.brand')->latest()->paginate(20)
        );
    }

    public function store(CheckoutRequest $request): JsonResponse
    {
        $data = $request->validated();
        $carId = $data['car_id'];
        unset($data['car_id']);

        $key = $request->header('Idempotency-Key');
        if ($key !== null && ! preg_match('/^[A-Za-z0-9_-]{8,64}$/', $key)) {
            abort(422, 'Invalid Idempotency-Key header.');
        }

        $order = $this->orders->place($request->user(), $carId, $data, $key);

        return (new OrderResource($order->load('car.brand')))->response()->setStatusCode($order->wasRecentlyCreated ? 201 : 200);
    }

    public function show(Request $request, Order $order): OrderResource
    {
        $this->authorize('view', $order);

        return new OrderResource($order->load('car.brand', 'payments', 'events', 'user'));
    }

    public function pay(PayRequest $request, Order $order): JsonResponse
    {
        $this->authorize('pay', $order);

        try {
            $order = $this->orders->pay($order, [
                'number' => $request->card_number,
                'exp_month' => $request->exp_month,
                'exp_year' => $request->exp_year,
            ]); // CVC and PAN are never stored or logged
        } catch (PaymentDeclined $e) {
            return response()->json(['message' => $e->getMessage(), 'code' => 'payment_declined'], 402);
        }

        return (new OrderResource($order->load('car.brand', 'payments', 'events')))->response();
    }

    public function cancel(Request $request, Order $order): OrderResource
    {
        $this->authorize('cancel', $order);
        $order = $this->orders->cancel($order, $request->user()->id, 'Cancelled by customer');

        return new OrderResource($order->load('car.brand', 'events'));
    }
}
