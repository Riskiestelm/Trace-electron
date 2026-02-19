import { Howl } from 'howler';

const completeSound = new Howl({
  src: ['/sounds/complete.mp3'],
  volume: 0.5
});

const allCompleteSound = new Howl({
  src: ['/sounds/all-complete.mp3'],
  volume: 0.65
});

export function playTaskCompleteSound() {
  completeSound.play();
}

export function playAllCompleteSound() {
  allCompleteSound.play();
}
