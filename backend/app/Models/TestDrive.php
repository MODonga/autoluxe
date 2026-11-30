<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TestDrive extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['scheduled_at' => 'datetime'];
    }

    public function car(): BelongsTo { return $this->belongsTo(Car::class); }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
}
