<?php
namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Order */
class OrderResource extends JsonResource
{
    /** @return array<int|string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'number' => $this->number,
            'status' => $this->status->value,
            'car' => new CarResource($this->whenLoaded('car')),
            'customer' => $this->when($request->user()?->isAdmin(), fn () => [
                'name' => $this->user->name, 'email' => $this->user->email,
            ]),
            'price_cents' => $this->price_cents,
            'tax_cents' => $this->tax_cents,
            'fees_cents' => $this->fees_cents,
            'total_cents' => $this->total_cents,
            'deposit_cents' => $this->deposit_cents,
            'balance_cents' => $this->total_cents - $this->deposit_cents,
            'currency' => $this->currency,
            'billing' => [
                'name' => $this->billing_name, 'address' => $this->billing_address,
                'city' => $this->billing_city, 'postal' => $this->billing_postal, 'country' => $this->billing_country,
            ],
            'expires_at' => $this->expires_at?->toIso8601String(),
            'paid_at' => $this->paid_at?->toIso8601String(),
            'created_at' => $this->created_at->toIso8601String(),
            'payments' => $this->whenLoaded('payments', fn () => $this->payments->map(fn ($p) => [
                'reference' => $p->reference, 'amount_cents' => $p->amount_cents, 'status' => $p->status,
                'card' => $p->card_brand ? "{$p->card_brand} •••• {$p->card_last4}" : null,
                'created_at' => $p->created_at->toIso8601String(),
            ])),
            'timeline' => $this->whenLoaded('events', fn () => $this->events->map(fn ($e) => [
                'status' => $e->to_status, 'note' => $e->note, 'at' => $e->created_at->toIso8601String(),
            ])),
        ];
    }
}
