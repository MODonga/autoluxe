<?php
namespace App\Models;

use App\Enums\OrderStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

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

    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function car(): BelongsTo { return $this->belongsTo(Car::class)->withTrashed(); }
    public function payments(): HasMany { return $this->hasMany(Payment::class); }
    public function events(): HasMany { return $this->hasMany(OrderEvent::class)->orderBy('id'); }
}
