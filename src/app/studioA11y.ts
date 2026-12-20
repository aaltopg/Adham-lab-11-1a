import { animals, animalIds, type AnimalId } from "./studioAnimals";

export function getAnimalArtworkLabel(id: AnimalId) {
  return `رسمة ${animals[id].label}. ${animals[id].parts.map(part => part.name).join("، ")}`;
}

export function getAnimalPartLabel(id: AnimalId, index: number) {
  const part = animals[id].parts[index];
  return part ? `${animals[id].label}، ${part.name}` : animals[id].label;
}

export function getAnimalChoices() {
  return animalIds.map(id => ({ id, label: animals[id].label }));
}
