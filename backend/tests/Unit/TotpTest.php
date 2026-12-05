<?php

namespace Tests\Unit;

use App\Services\TwoFactor\Totp;
use InvalidArgumentException;
use PHPUnit\Framework\TestCase;

class TotpTest extends TestCase
{
    // The secret from the RFC 4226 appendix, in base32.
    private const SECRET_RAW = '12345678901234567890';
    private const SECRET_B32 = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';

    public function test_base32_round_trips_rfc_4648_vectors(): void
    {
        $totp = new Totp();
        $this->assertSame(self::SECRET_B32, $totp->base32Encode(self::SECRET_RAW));
        $this->assertSame(self::SECRET_RAW, $totp->base32Decode(self::SECRET_B32));
        // Spaces, lower case and padding are accepted: people paste keys in all shapes.
        $this->assertSame(self::SECRET_RAW, $totp->base32Decode('gezd gnbv gy3t qojq gezd gnbv gy3t qojq'));
    }

    public function test_hotp_matches_the_rfc_4226_test_vectors(): void
    {
        $totp = new Totp();
        $expected = ['755224', '287082', '359152', '969429', '338314', '254676', '287922', '162583', '399871', '520489'];
        foreach ($expected as $counter => $code) {
            $this->assertSame($code, $totp->hotp(self::SECRET_B32, $counter), "counter {$counter}");
        }
    }

    public function test_verify_accepts_the_current_step_and_one_step_of_clock_drift(): void
    {
        $totp = new Totp();
        $now = 1_700_000_000;
        $code = $totp->codeAt(self::SECRET_B32, $now);

        $this->assertSame($totp->currentStep($now), $totp->verify(self::SECRET_B32, $code, 1, $now));
        $this->assertNotNull($totp->verify(self::SECRET_B32, $code, 1, $now + 30));
        $this->assertNotNull($totp->verify(self::SECRET_B32, $code, 1, $now - 30));
        $this->assertNull($totp->verify(self::SECRET_B32, $code, 1, $now + 120));
        $this->assertNull($totp->verify(self::SECRET_B32, $code, 0, $now + 30));
        $this->assertNull($totp->verify(self::SECRET_B32, '000000', 1, $now));
        $this->assertNull($totp->verify(self::SECRET_B32, '12345', 1, $now));
    }

    public function test_generated_secrets_are_unique_base32_of_the_expected_size(): void
    {
        $totp = new Totp();
        $a = $totp->generateSecret();
        $b = $totp->generateSecret();

        $this->assertNotSame($a, $b);
        $this->assertSame(32, strlen($a)); // 20 bytes -> 32 base32 characters
        $this->assertSame(20, strlen($totp->base32Decode($a)));
        $this->assertMatchesRegularExpression('/^[A-Z2-7]+$/', $a);
    }

    public function test_invalid_base32_is_rejected(): void
    {
        $this->expectException(InvalidArgumentException::class);
        (new Totp())->base32Decode('not-a-base32-secret!');
    }

    public function test_provisioning_uri_carries_everything_an_authenticator_needs(): void
    {
        $uri = (new Totp())->provisioningUri('AutoLuxe', 'admin@autoluxe.test', self::SECRET_B32);

        $this->assertStringStartsWith('otpauth://totp/AutoLuxe:admin%40autoluxe.test?', $uri);
        $this->assertStringContainsString('secret='.self::SECRET_B32, $uri);
        $this->assertStringContainsString('issuer=AutoLuxe', $uri);
        $this->assertStringContainsString('period=30', $uri);
        $this->assertStringContainsString('digits=6', $uri);
    }
}
