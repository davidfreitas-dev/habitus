<?php

declare(strict_types=1);

namespace App\Application\UseCase;

use App\Application\DTO\Habit\SyncStreakFreezesRequestDTO;
use App\Domain\Repository\StreakFreezeRepositoryInterface;

readonly class SyncStreakFreezesUseCase
{
    public function __construct(
        private StreakFreezeRepositoryInterface $streakFreezeRepository,
    ) {
    }

    /**
     * @return string[]
     */
    public function execute(int $userId, SyncStreakFreezesRequestDTO $dto): array
    {
        if ($dto->frozenDates !== []) {
            $this->streakFreezeRepository->saveFrozenDates($userId, $dto->frozenDates);
        }

        return $this->streakFreezeRepository->findFrozenDatesByUser($userId);
    }
}
