<?php

namespace Database\Seeders;

use App\Enums\BodyType;
use App\Models\Brand;
use App\Models\Car;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Demo accounts exist for local use, the browser suites and the screenshots. They are never
        // created in production: a shipped account with a documented password is an account takeover.
        // A production admin is created with `php artisan admin:2fa <email>` after registering normally.
        if (app()->environment(['local', 'testing'])) {
            User::unguarded(function () {
                User::updateOrCreate(['email' => 'admin@autoluxe.test'], [
                    'name' => 'Store Admin', 'role' => 'admin',
                    // env() only uses its default when the key is absent, and `KEY=` in .env (the shape
                    // .env.example ships) counts as present and empty. Fall back on empty too.
                    'password' => Hash::make(env('SEED_ADMIN_PASSWORD') ?: 'Admin#Pass2026'),
                ]);
                User::updateOrCreate(['email' => 'customer@autoluxe.test'], [
                    'name' => 'Demo Customer', 'role' => 'customer', 'phone' => '+1 555 010 2030',
                    'password' => Hash::make(env('SEED_CUSTOMER_PASSWORD') ?: 'Customer#Pass2026'),
                ]);
            });
        }

        mt_srand(2026); // deterministic data so docs/screenshots/tests are reproducible
        $colors = CatalogData::COLORS;
        $featurePool = CatalogData::FEATURES;
        $descIntro = [
            'Meticulously maintained and ready for the road.',
            'A standout example with a full service history.',
            'Showroom presentation, one careful owner.',
            'Balanced performance, comfort and efficiency.',
        ];
        $vinChars = str_split('ABCDEFGHJKLMNPRSTUVWXYZ0123456789');
        $count = 0;

        foreach (CatalogData::all() as $body => $models) {
            foreach ($models as $mi => [$brandName, $country, $model, $base, $fuel, $hp, $liters, $drive, $range, $trims]) {
                $brand = Brand::firstOrCreate(['slug' => Str::slug($brandName)], ['name' => $brandName, 'country' => $country]);

                foreach ([0, 1] as $variant) {
                    $isNew = $variant === 0;
                    $year = $isNew ? 2025 + mt_rand(0, 1) : 2019 + mt_rand(0, 4);
                    $mileage = $isNew ? mt_rand(0, 1) * mt_rand(50, 900) : mt_rand(18, 95) * 1000;
                    $trim = $trims[($mi + $variant * 2 + mt_rand(0, 1)) % count($trims)];
                    $depr = $isNew ? 1.0 : (1 - min(0.55, (2026 - $year) * 0.075 + $mileage / 900000));
                    $trimBump = 1 + array_search($trim, $trims) * 0.07;
                    $price = (int) (round($base * $trimBump * $depr / 100) * 100); // dollars, rounded to $100
                    [$color, $hex] = $colors[mt_rand(0, count($colors) - 1)];

                    $feats = array_values(array_intersect_key($featurePool, array_flip((array) array_rand($featurePool, mt_rand(6, 11)))));
                    $vin = '';
                    for ($i = 0; $i < 17; $i++) { $vin .= $vinChars[mt_rand(0, count($vinChars) - 1)]; }

                    $title = "{$year} {$brandName} {$model} {$trim}";
                    $powerLine = $fuel === 'electric'
                        ? "Electric drivetrain with {$hp} hp and roughly {$range} miles of range."
                        : "{$hp} hp ".($liters ? "from a {$liters}L engine" : 'powertrain').' ('.$fuel.').';
                    $roll = mt_rand(1, 100);

                    Car::create([
                        'brand_id' => $brand->id,
                        'slug' => Str::slug($title).'-'.strtolower(substr($vin, -4)),
                        'model' => $model, 'trim' => $trim, 'year' => $year,
                        'body_type' => BodyType::from($body),
                        'fuel_type' => $fuel,
                        'transmission' => ($body === 'coupe' || $body === 'convertible') && $roll < 20 ? 'manual' : 'automatic',
                        'drivetrain' => $drive,
                        'condition' => $isNew ? 'new' : 'used',
                        'mileage' => $mileage,
                        'price_cents' => $price * 100,
                        'currency' => 'USD',
                        'color' => $color, 'color_hex' => $hex,
                        'horsepower' => $hp, 'engine_liters' => $liters, 'range_miles' => $range,
                        'vin' => $vin,
                        'status' => $roll > 94 ? 'sold' : ($roll > 90 ? 'reserved' : 'available'),
                        'featured' => $roll <= 10,
                        'description' => $descIntro[mt_rand(0, 3)]." This {$title} in {$color} offers {$powerLine} "
                            .($isNew ? 'Factory warranty applies.' : "Inspected by our technicians, {$mileage} miles on the clock."),
                        'features' => $feats,
                        'published_at' => now()->subDays(mt_rand(1, 90)),
                    ]);
                    $count++;
                }
            }
        }
        $this->command?->info("Seeded {$count} cars.");
    }
}
