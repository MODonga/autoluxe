<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OutputEncodingTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_script_tag_in_car_text_is_stored_and_served_as_data(): void
    {
        $payload = '<script>alert("xss")</script> Clean car, one owner';
        $car = $this->makeCar(['description' => $payload]);

        $res = $this->getJson("/api/v1/cars/{$car->slug}")->assertOk();

        // Returned verbatim as data: the API never encodes it and never serves it as markup.
        $this->assertSame($payload, $res->json('data.description'));
        $this->assertStringContainsString('application/json', (string) $res->headers->get('content-type'));
        $this->assertStringNotContainsString('text/html', (string) $res->headers->get('content-type'));
    }

    public function test_a_script_tag_in_an_inquiry_is_stored_as_text(): void
    {
        $payload = '<img src=x onerror=alert(1)>';

        $this->postJson('/api/v1/inquiries', [
            'name' => 'Sam', 'email' => 'sam@example.test', 'message' => $payload,
        ])->assertCreated();

        $this->assertDatabaseHas('inquiries', ['message' => $payload]);
    }
}
