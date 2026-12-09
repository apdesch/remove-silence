type Players = Readonly<{
  active: HTMLMediaElement;
  standby: HTMLMediaElement;
}>;

// Long enough that the sound never dips between the two players.
const overlapMilliseconds = 15;

// Done on the elements, not in a render: the sound and the picture have to
// change in the same frame.
const takeOver = (players: Players) => {
  const { active, standby } = players;
  standby.playbackRate = active.playbackRate;
  standby.volume = active.volume;
  standby.muted = active.muted;
  standby.style.opacity = "1";
  active.style.opacity = "0";
  setTimeout(() => {
    active.muted = true;
  }, overlapMilliseconds);
};

export default takeOver;
