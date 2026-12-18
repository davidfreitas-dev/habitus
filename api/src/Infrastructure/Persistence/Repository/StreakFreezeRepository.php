<?php

declare(strict_types=1);

namespace App\Infrastructure\Persistence\Repository;

use App\Domain\Repository\StreakFreezeRepositoryInterface;
use PDO;

readonly class StreakFreezeRepository implements StreakFreezeRepositoryInterface
{
    public function __construct(private PDO $pdo)
    {
    }

    public function findFrozenDatesByUser(int $userId): array
    {
        $stmt = $this->pdo->prepare(
            'SELECT frozen_date FROM streak_freezes WHERE user_id = :user_id ORDER BY frozen_date ASC'
        );
        $stmt->execute(['user_id' => $userId]);

        /** @var string[] $rows */
        $rows = $stmt->fetchAll(PDO::FETCH_COLUMN);

        return array_values(array_map('strval', $rows));
    }

    public function saveFrozenDates(int $userId, array $dates): void
    {
        $validDates = array_values(array_unique(array_filter(
            $dates,
            static fn (string $date): bool => preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) === 1,
        )));

        if ($validDates === []) {
            return;
        }

        $stmt = $this->pdo->prepare(
            'INSERT IGNORE INTO streak_freezes (user_id, frozen_date) VALUES (:user_id, :frozen_date)'
        );

        foreach ($validDates as $date) {
            $stmt->execute([
                'user_id' => $userId,
                'frozen_date' => $date,
            ]);
        }
    }
}
