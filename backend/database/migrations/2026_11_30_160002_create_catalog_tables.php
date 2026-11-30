<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('brands', function (Blueprint $t) {
            $t->id();
            $t->string('name', 60)->unique();
            $t->string('slug', 80)->unique();
            $t->string('country', 60)->nullable();
            $t->timestamps();
        });

        Schema::create('cars', function (Blueprint $t) {
            $t->id();
            $t->foreignId('brand_id')->constrained()->restrictOnDelete();
            $t->string('slug', 160)->unique();
            $t->string('model', 80);
            $t->string('trim', 80)->nullable();
            $t->unsignedSmallInteger('year');
            $t->string('body_type', 20)->index();      // sedan, suv, coupe...
            $t->string('fuel_type', 20)->index();      // petrol, diesel, hybrid, electric
            $t->string('transmission', 20);
            $t->string('drivetrain', 10)->nullable();  // FWD, RWD, AWD
            $t->string('condition', 10)->default('used')->index(); // new, used
            $t->unsignedInteger('mileage')->default(0);
            $t->unsignedBigInteger('price_cents')->index(); // USD cents, never floats
            $t->string('currency', 3)->default('USD');
            $t->string('color', 40);
            $t->string('color_hex', 7)->default('#888888');
            $t->unsignedSmallInteger('horsepower')->nullable();
            $t->decimal('engine_liters', 3, 1)->nullable();
            $t->unsignedSmallInteger('range_miles')->nullable(); // EV
            $t->string('vin', 17)->unique();
            $t->string('status', 12)->default('available')->index(); // available, reserved, sold
            $t->boolean('featured')->default(false)->index();
            $t->text('description');
            $t->json('features')->nullable();
            $t->unsignedInteger('views')->default(0);
            $t->timestamp('published_at')->nullable()->index();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['status', 'price_cents']);
            $t->index(['brand_id', 'model']);
        });

        Schema::create('favorites', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('car_id')->constrained()->cascadeOnDelete();
            $t->timestamps();
            $t->unique(['user_id', 'car_id']);
        });
    }
    public function down(): void
    {
        Schema::dropIfExists('favorites');
        Schema::dropIfExists('cars');
        Schema::dropIfExists('brands');
    }
};
