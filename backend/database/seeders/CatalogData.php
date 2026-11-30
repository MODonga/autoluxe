<?php
namespace Database\Seeders;

/**
 * Curated catalog blueprint: [brand, country, model, base price USD, fuel, hp, liters|null, drivetrain, range|null, trims]
 * 8 body types x 10 models; each model yields two listings (one newer, one pre-owned) = 20 cars per body type.
 */
class CatalogData
{
    public const COLORS = [
        ['Alpine White', '#f4f4f2'], ['Obsidian Black', '#0b0b0d'], ['Titanium Silver', '#b8bcc2'],
        ['Midnight Blue', '#14233f'], ['Racing Red', '#b3121f'], ['Graphite Grey', '#4a4d52'],
        ['Forest Green', '#1f3d2b'], ['Burnt Orange', '#c2561a'], ['Champagne Gold', '#c9b48a'], ['Deep Burgundy', '#4a1520'],
    ];

    public const FEATURES = [
        'Adaptive cruise control', 'Lane keep assist', 'Blind spot monitoring', 'Heated front seats', 'Ventilated seats',
        'Panoramic sunroof', 'Wireless Apple CarPlay', 'Android Auto', 'Premium audio system', '360 degree camera',
        'Head-up display', 'Ambient lighting', 'Power tailgate', 'LED matrix headlights', 'Keyless entry',
        'Heated steering wheel', 'Wireless phone charging', 'Digital instrument cluster', 'Parking sensors', 'Remote start',
    ];

    public static function all(): array
    {
        return [
            'sedan' => [
                ['Toyota', 'Japan', 'Camry', 28000, 'hybrid', 208, 2.5, 'FWD', null, ['LE', 'SE', 'XLE']],
                ['Honda', 'Japan', 'Accord', 29000, 'hybrid', 204, 2.0, 'FWD', null, ['EX', 'Sport', 'Touring']],
                ['BMW', 'Germany', '3 Series', 46000, 'petrol', 255, 2.0, 'RWD', null, ['330i', '330i xDrive', 'M340i']],
                ['Mercedes-Benz', 'Germany', 'C-Class', 48000, 'petrol', 255, 2.0, 'RWD', null, ['C 300', 'C 300 4MATIC', 'AMG C 43']],
                ['Audi', 'Germany', 'A4', 44000, 'petrol', 261, 2.0, 'AWD', null, ['Premium', 'Premium Plus', 'Prestige']],
                ['Tesla', 'USA', 'Model 3', 42000, 'electric', 283, null, 'RWD', 272, ['Standard', 'Long Range', 'Performance']],
                ['Hyundai', 'South Korea', 'Sonata', 26000, 'petrol', 191, 2.5, 'FWD', null, ['SEL', 'N Line', 'Limited']],
                ['Lexus', 'Japan', 'ES', 43000, 'hybrid', 215, 2.5, 'FWD', null, ['300h', '300h Luxury', 'F Sport']],
                ['Genesis', 'South Korea', 'G80', 56000, 'petrol', 300, 2.5, 'RWD', null, ['2.5T', '3.5T', 'Prestige']],
                ['Volkswagen', 'Germany', 'Passat', 27000, 'petrol', 174, 2.0, 'FWD', null, ['S', 'SE', 'R-Line']],
            ],
            'suv' => [
                ['Toyota', 'Japan', 'RAV4', 33000, 'hybrid', 219, 2.5, 'AWD', null, ['LE', 'XLE', 'Limited']],
                ['Honda', 'Japan', 'CR-V', 34000, 'hybrid', 204, 2.0, 'AWD', null, ['EX', 'Sport Touring', 'EX-L']],
                ['BMW', 'Germany', 'X5', 67000, 'petrol', 335, 3.0, 'AWD', null, ['xDrive40i', 'xDrive50e', 'M60i']],
                ['Mercedes-Benz', 'Germany', 'GLE', 70000, 'petrol', 362, 3.0, 'AWD', null, ['GLE 450', 'GLE 450e', 'AMG GLE 53']],
                ['Porsche', 'Germany', 'Macan', 62000, 'petrol', 261, 2.0, 'AWD', null, ['Base', 'S', 'GTS']],
                ['Tesla', 'USA', 'Model Y', 48000, 'electric', 295, null, 'AWD', 310, ['Long Range', 'Performance', 'Standard']],
                ['Ford', 'USA', 'Explorer', 40000, 'petrol', 300, 2.3, 'AWD', null, ['XLT', 'Limited', 'ST-Line']],
                ['Land Rover', 'UK', 'Defender 110', 64000, 'petrol', 395, 3.0, 'AWD', null, ['S', 'SE', 'X-Dynamic']],
                ['Volvo', 'Sweden', 'XC90', 58000, 'hybrid', 455, 2.0, 'AWD', null, ['Core', 'Plus', 'Ultimate']],
                ['Hyundai', 'South Korea', 'Tucson', 29000, 'hybrid', 226, 1.6, 'AWD', null, ['SEL', 'N Line', 'Limited']],
            ],
            'coupe' => [
                ['BMW', 'Germany', '4 Series', 52000, 'petrol', 255, 2.0, 'RWD', null, ['430i', 'M440i', 'M4']],
                ['Mercedes-Benz', 'Germany', 'CLE', 58000, 'petrol', 255, 2.0, 'AWD', null, ['CLE 300', 'CLE 450', 'AMG CLE 53']],
                ['Audi', 'Germany', 'A5', 49000, 'petrol', 261, 2.0, 'AWD', null, ['Premium', 'Prestige', 'S5']],
                ['Porsche', 'Germany', '911 Carrera', 118000, 'petrol', 379, 3.0, 'RWD', null, ['Carrera', 'Carrera S', 'GTS']],
                ['Chevrolet', 'USA', 'Camaro', 36000, 'petrol', 275, 2.0, 'RWD', null, ['1LT', '2SS', 'ZL1']],
                ['Ford', 'USA', 'Mustang', 38000, 'petrol', 480, 5.0, 'RWD', null, ['EcoBoost', 'GT', 'Dark Horse']],
                ['Nissan', 'Japan', 'Z', 43000, 'petrol', 400, 3.0, 'RWD', null, ['Sport', 'Performance', 'Nismo']],
                ['Toyota', 'Japan', 'GR86', 31000, 'petrol', 228, 2.4, 'RWD', null, ['Base', 'Premium', 'TRD']],
                ['Lexus', 'Japan', 'RC F', 70000, 'petrol', 472, 5.0, 'RWD', null, ['RC 350', 'RC F', 'Track Edition']],
                ['Jaguar', 'UK', 'F-Type', 72000, 'petrol', 444, 5.0, 'AWD', null, ['P300', 'P450', 'R']],
            ],
            'hatchback' => [
                ['Volkswagen', 'Germany', 'Golf GTI', 32000, 'petrol', 241, 2.0, 'FWD', null, ['S', 'SE', 'Autobahn']],
                ['Honda', 'Japan', 'Civic Hatchback', 27000, 'petrol', 180, 1.5, 'FWD', null, ['Sport', 'EX-L', 'Sport Touring']],
                ['Mazda', 'Japan', 'Mazda3', 26000, 'petrol', 191, 2.5, 'AWD', null, ['Select', 'Preferred', 'Turbo']],
                ['Toyota', 'Japan', 'Prius', 29000, 'hybrid', 194, 2.0, 'FWD', null, ['LE', 'XLE', 'Limited']],
                ['Hyundai', 'South Korea', 'i30 N', 34000, 'petrol', 276, 2.0, 'FWD', null, ['Base', 'Performance', 'Limited']],
                ['Mini', 'UK', 'Cooper S', 31000, 'petrol', 189, 2.0, 'FWD', null, ['Classic', 'Signature', 'JCW']],
                ['Nissan', 'Japan', 'Leaf', 29000, 'electric', 147, null, 'FWD', 212, ['S', 'SV', 'SV Plus']],
                ['Kia', 'South Korea', 'Soul', 22000, 'petrol', 147, 2.0, 'FWD', null, ['LX', 'EX', 'GT-Line']],
                ['Audi', 'Germany', 'A3 Sportback', 38000, 'petrol', 201, 2.0, 'AWD', null, ['Premium', 'Premium Plus', 'S3']],
                ['Subaru', 'Japan', 'Impreza', 24000, 'petrol', 182, 2.5, 'AWD', null, ['Base', 'Sport', 'RS']],
            ],
            'convertible' => [
                ['Mazda', 'Japan', 'MX-5 Miata', 30000, 'petrol', 181, 2.0, 'RWD', null, ['Sport', 'Club', 'Grand Touring']],
                ['BMW', 'Germany', 'Z4', 54000, 'petrol', 255, 2.0, 'RWD', null, ['sDrive30i', 'M40i', 'Pure Impulse']],
                ['Porsche', 'Germany', '718 Boxster', 70000, 'petrol', 300, 2.0, 'RWD', null, ['Base', 'S', 'GTS 4.0']],
                ['Mercedes-Benz', 'Germany', 'SL', 140000, 'petrol', 469, 4.0, 'AWD', null, ['SL 55', 'SL 63', 'Maybach']],
                ['Ford', 'USA', 'Mustang Convertible', 44000, 'petrol', 310, 2.3, 'RWD', null, ['EcoBoost', 'GT', 'GT Premium']],
                ['Chevrolet', 'USA', 'Corvette Stingray Convertible', 76000, 'petrol', 490, 6.2, 'RWD', null, ['1LT', '2LT', '3LT']],
                ['Audi', 'Germany', 'A5 Cabriolet', 58000, 'petrol', 261, 2.0, 'AWD', null, ['Premium', 'Prestige', 'S5']],
                ['Mini', 'UK', 'Cooper Convertible', 36000, 'petrol', 189, 2.0, 'FWD', null, ['Classic', 'Signature', 'JCW']],
                ['Jaguar', 'UK', 'F-Type Convertible', 78000, 'petrol', 444, 5.0, 'AWD', null, ['P300', 'P450', 'R']],
                ['Lexus', 'Japan', 'LC 500 Convertible', 110000, 'petrol', 471, 5.0, 'RWD', null, ['Base', 'Inspiration', 'Touring']],
            ],
            'truck' => [
                ['Ford', 'USA', 'F-150', 46000, 'petrol', 400, 3.5, '4WD', null, ['XLT', 'Lariat', 'Platinum']],
                ['Chevrolet', 'USA', 'Silverado 1500', 47000, 'petrol', 355, 5.3, '4WD', null, ['LT', 'RST', 'High Country']],
                ['Ram', 'USA', '1500', 49000, 'petrol', 395, 5.7, '4WD', null, ['Big Horn', 'Laramie', 'Limited']],
                ['Toyota', 'Japan', 'Tacoma', 38000, 'petrol', 278, 2.4, '4WD', null, ['SR5', 'TRD Off-Road', 'Limited']],
                ['Toyota', 'Japan', 'Tundra', 55000, 'hybrid', 437, 3.5, '4WD', null, ['SR5', 'Limited', '1794 Edition']],
                ['Ford', 'USA', 'Ranger', 35000, 'petrol', 270, 2.3, '4WD', null, ['XLT', 'Lariat', 'Raptor']],
                ['GMC', 'USA', 'Sierra 1500', 50000, 'diesel', 305, 3.0, '4WD', null, ['Elevation', 'SLT', 'Denali']],
                ['Nissan', 'Japan', 'Frontier', 33000, 'petrol', 310, 3.8, '4WD', null, ['S', 'SV', 'PRO-4X']],
                ['Rivian', 'USA', 'R1T', 75000, 'electric', 533, null, 'AWD', 314, ['Adventure', 'Adventure Max', 'Quad']],
                ['Honda', 'Japan', 'Ridgeline', 41000, 'petrol', 280, 3.5, 'AWD', null, ['Sport', 'RTL-E', 'Black Edition']],
            ],
            'wagon' => [
                ['Volvo', 'Sweden', 'V90 Cross Country', 58000, 'hybrid', 295, 2.0, 'AWD', null, ['Core', 'Plus', 'Ultimate']],
                ['Audi', 'Germany', 'A6 Allroad', 68000, 'petrol', 335, 3.0, 'AWD', null, ['Premium', 'Premium Plus', 'Prestige']],
                ['Subaru', 'Japan', 'Outback', 36000, 'petrol', 260, 2.4, 'AWD', null, ['Premium', 'Limited', 'Wilderness']],
                ['Mercedes-Benz', 'Germany', 'E-Class Estate', 76000, 'petrol', 362, 3.0, 'AWD', null, ['E 450', 'E 53 AMG', 'All-Terrain']],
                ['BMW', 'Germany', '3 Series Touring', 52000, 'petrol', 255, 2.0, 'AWD', null, ['330i', '330e', 'M340i']],
                ['Porsche', 'Germany', 'Taycan Cross Turismo', 108000, 'electric', 469, null, 'AWD', 247, ['4', '4S', 'Turbo']],
                ['Skoda', 'Czechia', 'Superb Combi', 39000, 'petrol', 268, 2.0, 'AWD', null, ['SE', 'Sportline', 'Laurin & Klement']],
                ['Volkswagen', 'Germany', 'Golf Alltrack', 34000, 'petrol', 174, 2.0, 'AWD', null, ['S', 'SE', 'SEL']],
                ['Toyota', 'Japan', 'Corolla Cross Hybrid', 28000, 'hybrid', 196, 2.0, 'AWD', null, ['S', 'SE', 'XSE']],
                ['Kia', 'South Korea', 'EV6 GT-Line', 52000, 'electric', 320, null, 'AWD', 282, ['Light', 'Wind', 'GT-Line']],
            ],
            'van' => [
                ['Mercedes-Benz', 'Germany', 'V-Class', 72000, 'diesel', 237, 2.0, 'RWD', null, ['Avantgarde', 'Exclusive', 'AMG Line']],
                ['Toyota', 'Japan', 'Sienna', 41000, 'hybrid', 245, 2.5, 'AWD', null, ['LE', 'XLE', 'Platinum']],
                ['Honda', 'Japan', 'Odyssey', 40000, 'petrol', 280, 3.5, 'FWD', null, ['EX', 'EX-L', 'Elite']],
                ['Chrysler', 'USA', 'Pacifica', 42000, 'hybrid', 260, 3.6, 'FWD', null, ['Select', 'Limited', 'Pinnacle']],
                ['Kia', 'South Korea', 'Carnival', 38000, 'petrol', 290, 3.5, 'FWD', null, ['LX', 'EX', 'SX Prestige']],
                ['Ford', 'USA', 'Transit Connect', 30000, 'petrol', 162, 2.0, 'FWD', null, ['XL', 'XLT', 'Titanium']],
                ['Volkswagen', 'Germany', 'ID. Buzz', 62000, 'electric', 282, null, 'RWD', 234, ['Pro', 'Pro S', 'Pro S Plus']],
                ['Ford', 'USA', 'E-Transit', 51000, 'electric', 266, null, 'RWD', 126, ['Cargo', 'Crew', 'Passenger']],
                ['Mercedes-Benz', 'Germany', 'Sprinter', 56000, 'diesel', 188, 2.0, 'RWD', null, ['Cargo', 'Crew', 'Passenger']],
                ['Toyota', 'Japan', 'HiAce', 36000, 'diesel', 174, 2.8, 'RWD', null, ['Standard', 'Comfort', 'Grand Cabin']],
            ],
        ];
    }
}
