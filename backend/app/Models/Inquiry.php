<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int|null $car_id
 * @property int|null $user_id
 * @property string $name
 * @property string $email
 * @property string $message
 * @property string $status
 * @property string|null $ip
 * @property \Illuminate\Support\Carbon $created_at
 * @property \Illuminate\Support\Carbon $updated_at
 * @property-read Car|null $car
 */
class Inquiry extends Model
{
    protected $guarded = ['id', 'status'];

    /** @return BelongsTo<Car, $this> */
    public function car(): BelongsTo { return $this->belongsTo(Car::class); }
}
