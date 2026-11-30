<?php

namespace App\Console\Commands;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ExpireOrders extends Command
{
    protected $signature = 'orders:expire';
    protected $description = 'Release cars held by unpaid orders whose hold has expired';

    public function handle(OrderService $orders): int
    {
        $n = 0;
        Order::where('status', OrderStatus::PendingPayment)->where('expires_at', '<', now())
            ->chunkById(100, function ($chunk) use ($orders, &$n) {
                foreach ($chunk as $order) {
                    DB::transaction(function () use ($order, $orders, &$n) {
                        $fresh = Order::whereKey($order->id)->lockForUpdate()->first();
                        $orders->expire($fresh);
                        $n++;
                    });
                }
            });
        $this->info("Expired {$n} order(s).");

        return self::SUCCESS;
    }
}
