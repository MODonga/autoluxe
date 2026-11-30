<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $t) {
            $t->id();
            $t->string('number', 20)->unique();
            $t->foreignId('user_id')->constrained()->restrictOnDelete();
            $t->foreignId('car_id')->constrained()->restrictOnDelete();
            $t->string('status', 20)->default('pending_payment')->index();
            // Price snapshot: later price edits must never change an existing order.
            $t->unsignedBigInteger('price_cents');
            $t->unsignedBigInteger('tax_cents');
            $t->unsignedBigInteger('fees_cents');
            $t->unsignedBigInteger('total_cents');
            $t->unsignedBigInteger('deposit_cents');
            $t->string('currency', 3)->default('USD');
            $t->string('payment_method', 20)->default('card');
            $t->string('idempotency_key', 64)->nullable();
            $t->string('billing_name', 120);
            $t->string('billing_address', 255);
            $t->string('billing_city', 80);
            $t->string('billing_postal', 20);
            $t->string('billing_country', 2);
            $t->text('notes')->nullable();
            $t->timestamp('expires_at')->nullable()->index(); // unpaid holds expire
            $t->timestamp('paid_at')->nullable();
            $t->timestamp('cancelled_at')->nullable();
            $t->timestamps();
            $t->unique(['user_id', 'idempotency_key']);
        });

        Schema::create('payments', function (Blueprint $t) {
            $t->id();
            $t->foreignId('order_id')->constrained()->cascadeOnDelete();
            $t->string('provider', 20);
            $t->string('reference', 64)->unique();
            $t->unsignedBigInteger('amount_cents');
            $t->string('currency', 3);
            $t->string('status', 12)->index(); // succeeded, failed, refunded
            $t->string('card_brand', 20)->nullable();
            $t->string('card_last4', 4)->nullable();
            $t->string('failure_reason')->nullable();
            $t->timestamps();
        });

        Schema::create('order_events', function (Blueprint $t) {
            $t->id();
            $t->foreignId('order_id')->constrained()->cascadeOnDelete();
            $t->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('from_status', 20)->nullable();
            $t->string('to_status', 20);
            $t->string('note')->nullable();
            $t->timestamps();
        });

        Schema::create('test_drives', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('car_id')->constrained()->cascadeOnDelete();
            $t->dateTime('scheduled_at')->index();
            $t->string('status', 12)->default('requested')->index();
            $t->string('note', 500)->nullable();
            $t->timestamps();
            $t->unique(['car_id', 'scheduled_at']); // no double booking
        });

        Schema::create('inquiries', function (Blueprint $t) {
            $t->id();
            $t->foreignId('car_id')->nullable()->constrained()->nullOnDelete();
            $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $t->string('name', 120);
            $t->string('email', 190);
            $t->string('message', 2000);
            $t->string('status', 12)->default('new')->index();
            $t->string('ip', 45)->nullable();
            $t->timestamps();
        });

        Schema::create('audit_logs', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $t->string('action', 60)->index();
            $t->string('subject_type', 60)->nullable();
            $t->unsignedBigInteger('subject_id')->nullable();
            $t->json('meta')->nullable();
            $t->string('ip', 45)->nullable();
            $t->timestamp('created_at')->useCurrent();
            $t->index(['subject_type', 'subject_id']);
        });
    }
    public function down(): void
    {
        foreach (['audit_logs','inquiries','test_drives','order_events','payments','orders'] as $t) Schema::dropIfExists($t);
    }
};
