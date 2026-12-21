/**
 * Sample study answers used only while no backend address is configured
 * (see src/lib/api.ts). They let every part of the interface be exercised.
 */

function intent(prompt: string) {
  const p = prompt.toLowerCase();
  if (/(practice|quiz|question|mcq|test me)/.test(p)) return "practice";
  if (/(summar|overview|tl;dr|key points)/.test(p)) return "summary";
  if (/(revision|revise|cheat ?sheet|flashcard)/.test(p)) return "revision";
  if (/(code|program|python|algorithm|implement)/.test(p)) return "code";
  return "explain";
}

export function sampleReply(prompt: string, documentName: string | null, attempt = 0): string {
  const source = documentName ? `**${documentName}**` : "your study material";
  const lead = attempt > 0 ? "Here is another way to look at it.\n\n" : "";

  switch (intent(prompt)) {
    case "summary":
      return `${lead}## Summary

Here are the main ideas from ${source}, condensed for a quick review.

### Core ideas
- **Layered design** — each layer solves one problem and hides its details from the layers above.
- **Encapsulation** — data gains a header at every layer on the way down and loses it on the way up.
- **Reliability vs. speed** — TCP guarantees ordered delivery; UDP trades that guarantee for lower latency.

### How the pieces fit

| Layer | Responsibility | Example |
| --- | --- | --- |
| Application | What the user's program needs | HTTP, DNS |
| Transport | Process-to-process delivery | TCP, UDP |
| Network | Routing between networks | IP |
| Link | Delivery on one physical hop | Ethernet, Wi-Fi |

### Worth remembering
1. Every layer only talks to the layer directly above and below it.
2. Addressing changes per layer: ports, IP addresses, then MAC addresses.
3. Congestion control lives in the transport layer, not the network layer.

> **Tip:** if you can redraw the table above from memory, you understand the chapter's structure.

Want me to turn this into practice questions or a one-page revision sheet?`;

    case "practice":
      return `${lead}## Practice questions

Based on ${source}. Try each one before opening the answer key.

1. **Why does TCP use a three-way handshake instead of two?**
2. **A sender's window size is 4 and segment 2 is lost. What happens under Go-Back-N?**
3. **Calculate the efficiency of a link** where the transmission time is 1 ms and the propagation delay is 4 ms (stop-and-wait).
4. **True or false:** UDP provides flow control.
5. **Which layer is responsible for routing packets between networks?**

---

### Answer key

1. Both sides must confirm they can *send and receive*. Two messages only prove one direction.
2. The sender retransmits segment 2 **and every segment after it**, even those already received.
3. Using $a = \\frac{T_{prop}}{T_{trans}} = 4$:

$$
\\eta = \\frac{1}{1 + 2a} = \\frac{1}{9} \\approx 11.1\\%
$$

4. **False** — UDP has no flow control, no congestion control and no retransmission.
5. The **network layer** (IP).

Tell me your answers and I'll point out which topics to revisit.`;

    case "revision":
      return `${lead}## Revision notes

A compact sheet built from ${source}.

### Must-know definitions
- **Protocol** — an agreed set of rules for exchanging data.
- **Throughput** — data actually delivered per second.
- **Latency** — time for one packet to travel end to end.
- **MTU** — the largest frame a link can carry.

### Formulas

$$
\\text{Total delay} = d_{proc} + d_{queue} + d_{trans} + d_{prop}
$$

$$
d_{trans} = \\frac{L}{R} \\qquad d_{prop} = \\frac{d}{s}
$$

### TCP vs UDP at a glance

| | TCP | UDP |
| --- | --- | --- |
| Connection | Yes (handshake) | No |
| Ordering | Guaranteed | Not guaranteed |
| Header size | 20 bytes | 8 bytes |
| Typical use | Web, email, files | Streaming, DNS, games |

### Common exam traps
1. Confusing **transmission** delay with **propagation** delay.
2. Forgetting that the receiver window and the congestion window both limit the sender.
3. Mixing up hubs (physical), switches (link) and routers (network).

Read this once tonight and once tomorrow morning — spaced review sticks far better than one long session.`;

    case "code":
      return `${lead}## Worked example

Here is a small, readable implementation related to ${source}, followed by an explanation.

\`\`\`python
def checksum(data: bytes) -> int:
    """16-bit one's complement checksum, as used in IP, TCP and UDP."""
    if len(data) % 2:
        data += b"\\x00"

    total = 0
    for i in range(0, len(data), 2):
        total += (data[i] << 8) + data[i + 1]
        total = (total & 0xFFFF) + (total >> 16)  # wrap the carry

    return ~total & 0xFFFF
\`\`\`

### What it does
1. Pads the data so it splits evenly into 16-bit words.
2. Adds the words together, folding any overflow back into the sum.
3. Flips every bit to produce the final checksum.

### Why it matters
The receiver runs the same sum over the data *plus* the checksum. If the result is \`0xFFFF\`, nothing was corrupted in transit.

**Complexity:** $O(n)$ time and $O(1)$ extra space.`;

    default:
      return `${lead}## Let's break it down

You asked: *"${prompt.trim().replace(/"/g, "'")}"* — here is an explanation grounded in ${source}.

### The idea in one sentence
Complex systems become manageable when each part has **one clear job** and a simple way to talk to its neighbours.

### An everyday analogy
Think of sending a parcel. You write the letter, the post office adds an address label, and the courier decides the route. Nobody needs to know how the others do their job — only what they hand over.

### Step by step
1. **Start with what goes in and what comes out.** Ignore the internals at first.
2. **Follow one example all the way through.** A single concrete case reveals the pattern.
3. **Name the rule.** Once you can state it in your own words, you own the concept.

### Check your understanding
- Can you explain it to a classmate in under a minute?
- Can you give one example that fits the rule and one that breaks it?

If any step feels shaky, tell me which one and I'll go deeper with a worked example.`;
  }
}
