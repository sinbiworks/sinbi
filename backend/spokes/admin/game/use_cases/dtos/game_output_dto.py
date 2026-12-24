from dataclasses import dataclass

from ...domain.entities.game_entity import GameEntity
from ...domain.entities.routine_entity import RoutineEntity


@dataclass(frozen=True)
class GameOutputDto:
    reports: list[GameEntity]


@dataclass(frozen=True)
class RoutineListOutputDto:
    routines: list[RoutineEntity]
