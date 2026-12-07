<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property int|null $user_id
 * @property string $action
 * @property string|null $subject_type
 * @property int|null $subject_id
 * @property array<string, mixed>|null $meta
 * @property string|null $ip
 * @property \Illuminate\Support\Carbon $created_at
 */
class AuditLog extends Model
{
    public const UPDATED_AT = null;
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['meta' => 'array'];
    }
}
