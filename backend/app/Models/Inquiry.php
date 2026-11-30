<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Inquiry extends Model
{
    protected $guarded = ['id', 'status'];

    public function car(): BelongsTo { return $this->belongsTo(Car::class); }
}
