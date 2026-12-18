<?php

declare(strict_types=1);

namespace App\Domain\Repository;

interface StreakFreezeRepositoryInterface
{
    /**
     * @return string[] ISO dates (YYYY-MM-DD) sorted ascending
     */
    public function findFrozenDatesByUser(int $userId): array;

    /**
     * @param string[] $dates ISO dates (YYYY-MM-DD)
     */
    public function saveFrozenDates(int $userId, array $dates): void;
}
