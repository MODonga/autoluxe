<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Favorite extends Model
{
    protected $guarded = ['id'];

    public function car(): BelongsTo { return $this->belongsTo(Car::class); }
}
