<?php
namespace App\Models;

use App\Enums\OrderStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property string $number
 * @property int $user_id
 * @property int $car_id
 * @property OrderStatus $status
 * @property int $price_cents
 * @property int $tax_cents
 * @property int $fees_cents
 * @property int $total_cents
 * @property int $deposit_cents
 * @property string $currency
 * @property string $payment_method
 * @property string|null $idempotency_key
 * @property string $billing_name
 * @property string $billing_address
 * @property string $billing_city
 * @property string $billing_postal
 * @property string $billing_country
 * @property string|null $notes
 * @property \Illuminate\Support\Carbon|null $expires_at
 * @property \Illuminate\Support\Carbon|null $paid_at
 * @property \Illuminate\Support\Carbon|null $cancelled_at
 * @property \Illuminate\Support\Carbon $created_at
 * @property \Illuminate\Support\Carbon $updated_at
 * @property-read User $user
 * @property-read Car $car
 * @property-read \Illuminate\Database\Eloquent\Collection<int, Payment> $payments
 * @property-read \Illuminate\Database\Eloquent\Collection<int, OrderEvent> $events
 */
class Order extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'status' => OrderStatus::class,
            'expires_at' => 'datetime',
            'paid_at' => 'datetime',
            'cancelled_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    /** @return BelongsTo<Car, $this> */
    public function car(): BelongsTo { return $this->belongsTo(Car::class)->withTrashed(); }
    /** @return HasMany<Payment, $this> */
    public function payments(): HasMany { return $this->hasMany(Payment::class); }
    /** @return HasMany<OrderEvent, $this> */
    public function events(): HasMany { return $this->hasMany(OrderEvent::class)->orderBy('id'); }
}
