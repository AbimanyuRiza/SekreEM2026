<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use RuntimeException;

class UserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * Set SEED_USER_PASSWORD_SUFFIX in .env before running this seeder
     * (password generated per division: "<slug>_<SEED_USER_PASSWORD_SUFFIX>").
     */
    public function run(): void
    {
        $passwordSuffix = (string) env('SEED_USER_PASSWORD_SUFFIX', '');
        if ($passwordSuffix === '') {
            throw new RuntimeException(
                'SEED_USER_PASSWORD_SUFFIX belum diset di .env. Isi terlebih dahulu sebelum menjalankan UserSeeder.'
            );
        }

        $divisions = [
            ['slug' => 'ketum', 'name' => 'Ketua Umum'],
            ['slug' => 'waketum', 'name' => 'Wakil Ketua Umum'],
            ['slug' => 'sekum', 'name' => 'Sekretaris Umum'],
            ['slug' => 'bendum', 'name' => 'Bendahara Umum'],
            ['slug' => 'personalia', 'name' => 'Biro Personalia'],
            ['slug' => 'ekraf', 'name' => 'Ekonomi Kreatif'],
            ['slug' => 'psdm', 'name' => 'PSDM'],
            ['slug' => 'mikat', 'name' => 'Minat & Bakat'],
            ['slug' => 'humas', 'name' => 'Hubungan Masyarakat'],
            ['slug' => 'sosma', 'name' => 'Sosial Masyarakat'],
            ['slug' => 'medinfo', 'name' => 'Media & Informasi'],
            ['slug' => 'rnd', 'name' => 'Riset & Data'],
        ];

        foreach ($divisions as $division) {
            User::firstOrCreate(
                ['email' => "{$division['slug']}@em.uns.ac.id"],
                [
                    'name' => $division['name'],
                    'password' => Hash::make("{$division['slug']}_{$passwordSuffix}"),
                ]
            );
        }
    }
}
