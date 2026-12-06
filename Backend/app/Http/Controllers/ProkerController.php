<?php

namespace App\Http\Controllers;

use App\Models\Proker;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProkerController extends Controller
{
    private const ALLOWED_DIVISIONS = [
        'wakahim',
        'sekretaris',
        'bendahara',
        'personalia',
        'ekraf',
        'psdm',
        'mikat',
        'humas',
        'sosma',
        'medinfo',
        'rnd',
    ];

    /**
     * Resolve whether an authenticated email holds calendar-wide admin rights (Super Admin, Ketum, Waketum).
     */
    private function isCalendarAdmin(string $email): bool
    {
        $lower = strtolower(trim($email));

        return $lower === 'emailkomp@em.uns.ac.id'
            || str_contains($lower, 'ketum')
            || str_contains($lower, 'admin');
    }

    /**
     * Map an authenticated user's email to their division identifier.
     */
    private function resolveUserDivision(string $email): ?string
    {
        $lower = strtolower(trim($email));

        if (str_contains($lower, 'waketum')) {
            return 'wakahim';
        }
        if (str_contains($lower, 'sekum') || str_contains($lower, 'sekretaris')) {
            return 'sekretaris';
        }
        if (str_contains($lower, 'bendum') || str_contains($lower, 'bendahara')) {
            return 'bendahara';
        }
        if (str_contains($lower, 'personalia')) {
            return 'personalia';
        }
        if (str_contains($lower, 'ekraf')) {
            return 'ekraf';
        }
        if (str_contains($lower, 'psdm')) {
            return 'psdm';
        }
        if (str_contains($lower, 'mikat')) {
            return 'mikat';
        }
        if (str_contains($lower, 'humas')) {
            return 'humas';
        }
        if (str_contains($lower, 'sosma')) {
            return 'sosma';
        }
        if (str_contains($lower, 'medinfo')) {
            return 'medinfo';
        }
        if (str_contains($lower, 'rnd')) {
            return 'rnd';
        }

        return null;
    }

    private function canManageDivision(Request $request, string $targetDivision): bool
    {
        $email = (string) ($request->user()?->email ?? '');
        if ($this->isCalendarAdmin($email)) {
            return true;
        }

        $userDivision = $this->resolveUserDivision($email);
        return $userDivision !== null && $userDivision === $targetDivision;
    }

    public function index(): JsonResponse
    {
        $prokers = Proker::orderBy('startDate', 'asc')
            ->orderBy('time', 'asc')
            ->get();

        return response()->json($prokers);
    }

    public function show(string $id): JsonResponse
    {
        $proker = Proker::find($id);
        if (! $proker) {
            return response()->json(['message' => 'Proker tidak ditemukan'], 404);
        }

        return response()->json($proker);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'division' => ['required', 'string', Rule::in(self::ALLOWED_DIVISIONS)],
            'startDate' => ['required', 'date'],
            'endDate' => ['required', 'date', 'after_or_equal:startDate'],
            'time' => ['nullable', 'string', 'max:50'],
            'description' => ['nullable', 'string', 'max:5000'],
            'link' => ['nullable', 'url', 'max:1000'],
        ]);

        if (! $this->canManageDivision($request, $validated['division'])) {
            return response()->json([
                'message' => 'Akses ditolak: Anda hanya dapat membuat proker untuk divisi sendiri.',
            ], 403);
        }

        $proker = Proker::create($validated);

        return response()->json([
            'message' => 'Sukses disimpan',
            'data' => $proker,
        ], 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $proker = Proker::find($id);
        if (! $proker) {
            return response()->json(['message' => 'Proker tidak ditemukan'], 404);
        }

        if (! $this->canManageDivision($request, $proker->division)) {
            return response()->json([
                'message' => 'Akses ditolak: Anda hanya dapat mengubah proker divisi sendiri.',
            ], 403);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'division' => ['required', 'string', Rule::in(self::ALLOWED_DIVISIONS)],
            'startDate' => ['required', 'date'],
            'endDate' => ['required', 'date', 'after_or_equal:startDate'],
            'time' => ['nullable', 'string', 'max:50'],
            'description' => ['nullable', 'string', 'max:5000'],
            'link' => ['nullable', 'url', 'max:1000'],
        ]);

        if (! $this->canManageDivision($request, $validated['division'])) {
            return response()->json([
                'message' => 'Akses ditolak: Anda tidak dapat memindahkan proker ke divisi lain.',
            ], 403);
        }

        $proker->update($validated);

        return response()->json([
            'message' => 'Sukses diupdate',
            'data' => $proker,
        ]);
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $proker = Proker::find($id);
        if (! $proker) {
            return response()->json(['message' => 'Proker tidak ditemukan'], 404);
        }

        if (! $this->canManageDivision($request, $proker->division)) {
            return response()->json([
                'message' => 'Akses ditolak: Anda hanya dapat menghapus proker divisi sendiri.',
            ], 403);
        }

        $proker->delete();

        return response()->json(['message' => 'Berhasil dihapus']);
    }
}
