<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $user_id
 * @property int $car_id
 * @property \Illuminate\Support\Carbon $created_at
 * @property \Illuminate\Support\Carbon $updated_at
 * @property-read Car $car
 */
class Favorite extends Model
{
    protected $guarded = ['id'];

    /** @return BelongsTo<Car, $this> */
    public function car(): BelongsTo { return $this->belongsTo(Car::class); }
}
