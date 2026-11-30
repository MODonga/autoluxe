<?php
namespace App\Enums;

enum BodyType: string
{
    case Sedan = 'sedan';
    case Suv = 'suv';
    case Coupe = 'coupe';
    case Hatchback = 'hatchback';
    case Convertible = 'convertible';
    case Truck = 'truck';
    case Wagon = 'wagon';
    case Van = 'van';

    public function label(): string
    {
        return match ($this) {
            self::Suv => 'SUV',
            default => ucfirst($this->value),
        };
    }
}
