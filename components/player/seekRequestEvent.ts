// Safari on iPhone holds a seek until the video has loaded its start and
// sends no event until then, so the playhead wouldn't move. A seek also
// sends this event with the time it asked for, which the playhead shows.
const seekRequestEvent = "seekrequest";

export default seekRequestEvent;
