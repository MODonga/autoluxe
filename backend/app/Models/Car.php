<?php
namespace App\Models;

use App\Enums\BodyType;
use App\Enums\CarStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Car extends Model
{
    use HasFactory, SoftDeletes;

    protected $guarded = ['id', 'views'];

    protected function casts(): array
    {
        return [
            'features' => 'array',
            'featured' => 'boolean',
            'status' => CarStatus::class,
            'body_type' => BodyType::class,
            'published_at' => 'datetime',
            'engine_liters' => 'float',
        ];
    }

    public function brand(): BelongsTo
    {
        return $this->belongsTo(Brand::class);
    }

    public function getRouteKeyName(): string
    {
        return 'slug';
    }

    public function scopePublished(Builder $q): Builder
    {
        return $q->whereNotNull('published_at')->where('published_at', '<=', now());
    }

    /** Whitelisted filters only. Never pass raw request input into where(). */
    public function scopeFilter(Builder $q, array $f): Builder
    {
        return $q
            ->when($f['q'] ?? null, function (Builder $q, string $term) {
                // escape LIKE wildcards so users can't craft expensive patterns
                $like = '%'.addcslashes($term, '%_\\').'%';
                $q->where(fn (Builder $w) => $w
                    ->where('model', 'like', $like)
                    ->orWhere('trim', 'like', $like)
                    ->orWhereHas('brand', fn (Builder $b) => $b->where('name', 'like', $like)));
            })
            ->when($f['brand'] ?? null, fn (Builder $q, $v) => $q->whereHas('brand', fn (Builder $b) => $b->where('slug', $v)))
            ->when($f['body_type'] ?? null, fn (Builder $q, $v) => $q->where('body_type', $v))
            ->when($f['fuel_type'] ?? null, fn (Builder $q, $v) => $q->where('fuel_type', $v))
            ->when($f['transmission'] ?? null, fn (Builder $q, $v) => $q->where('transmission', $v))
            ->when($f['condition'] ?? null, fn (Builder $q, $v) => $q->where('condition', $v))
            ->when($f['status'] ?? null, fn (Builder $q, $v) => $q->where('status', $v))
            ->when($f['min_price'] ?? null, fn (Builder $q, $v) => $q->where('price_cents', '>=', (int) $v * 100))
            ->when($f['max_price'] ?? null, fn (Builder $q, $v) => $q->where('price_cents', '<=', (int) $v * 100))
            ->when($f['min_year'] ?? null, fn (Builder $q, $v) => $q->where('year', '>=', $v))
            ->when($f['max_year'] ?? null, fn (Builder $q, $v) => $q->where('year', '<=', $v))
            ->when($f['max_mileage'] ?? null, fn (Builder $q, $v) => $q->where('mileage', '<=', $v))
            ->when(! empty($f['featured']), fn (Builder $q) => $q->where('featured', true));
    }

    public function scopeSortBy(Builder $q, ?string $sort): Builder
    {
        return match ($sort) {
            'price_asc' => $q->orderBy('price_cents')->orderBy('id'),
            'price_desc' => $q->orderByDesc('price_cents')->orderBy('id'),
            'year_desc' => $q->orderByDesc('year')->orderBy('id'),
            'mileage_asc' => $q->orderBy('mileage')->orderBy('id'),
            default => $q->orderByDesc('published_at')->orderByDesc('id'),
        };
    }

    public function getTitleAttribute(): string
    {
        return trim("{$this->year} {$this->brand->name} {$this->model} {$this->trim}");
    }
}
