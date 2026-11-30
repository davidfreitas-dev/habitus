<?php

declare(strict_types=1);

namespace App\Application\UseCase;

use App\Application\DTO\Habit\DeleteAllHabitsRequestDTO;
use App\Domain\Entity\User;
use App\Domain\Exception\NotFoundException;
use App\Domain\Exception\ValidationException;
use App\Domain\Repository\HabitRepositoryInterface;
use App\Domain\Repository\UserRepositoryInterface;
use App\Infrastructure\Security\PasswordHasher;

class DeleteAllHabitsUseCase
{
    public function __construct(
        private readonly HabitRepositoryInterface $habitRepository,
        private readonly UserRepositoryInterface $userRepository,
        private readonly PasswordHasher $passwordHasher,
    ) {
    }

    /**
     * Verifies the user's password and deletes all habits and related completions for that user.
     *
     * @param DeleteAllHabitsRequestDTO $dto Request DTO containing the user's password.
     * @param int $userId The authenticated user ID.
     *
     * @throws NotFoundException If the user does not exist.
     * @throws ValidationException If the provided password does not match.
     */
    public function execute(DeleteAllHabitsRequestDTO $dto, int $userId): void
    {
        $user = $this->userRepository->findById($userId);

        if (!$user instanceof User) {
            throw new NotFoundException('Usuário não encontrado.');
        }

        if (!$this->passwordHasher->verify($dto->password, $user->getPassword())) {
            throw new ValidationException('A senha informada não confere.');
        }

        $this->habitRepository->deleteAllByUserId($userId);
    }
}
