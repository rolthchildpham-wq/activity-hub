# Papermorph pilot brief — Cầu lông: Hướng dẫn người chơi cơ bản

Status: authoring brief; not a published course  
Language: Vietnamese  
Audience: TOPKEY employees and first-time recreational players  
Target format: Papermorph narrated interactive web book  
First delivery: one short chapter for review before expanding

## Book identity

- Suggested slug: `badminton-player-basics`
- Working title: **Cầu lông từ sân đến trận đấu**
- Subtitle: **Hướng dẫn nhập môn cho người chơi TOPKEY**
- Visual direction: TOPKEY navy, court-green accents, crisp white court lines, warm shuttlecock-feather details; clear sports-instruction diagrams, not generic SaaS cards.
- Narration: natural Vietnamese, calm instructor voice, moderate pace.
- Captions: Vietnamese, synchronized to narration.
- Stage: landscape 16:9 for desktop lesson; player must remain usable on mobile.
- Motion: show only the movement or court area currently being explained; avoid decorative movement.

## Learning outcomes

After the introductory course, learners should be able to:
1. Identify the court, net, service areas, boundaries, racket, shuttlecock, and basic safety zones.
2. Explain the basic structure of a rally and how a point is won at a high level.
3. Demonstrate ready position, safe grip preparation, and basic movement concepts.
4. Understand why singles and doubles use different court boundaries in relevant situations.
5. Follow a simple TOPKEY recreational match flow and know when to ask the umpire/organizer.

## Chapter plan

| Chapter | Title | Main visual / interaction |
|---|---|---|
| 01 | Làm quen sân cầu lông | Top-down court diagram; tap court zones and equipment |
| 02 | Dụng cụ và an toàn | Racket/shuttlecock callouts; safety checklist |
| 03 | Một pha cầu diễn ra thế nào? | Animated rally path; identify the next safe position |
| 04 | Di chuyển và tư thế sẵn sàng | Footwork sequence; choose balanced vs unsafe posture |
| 05 | Hiểu trận đấu và cách tính điểm | Match-flow timeline; short scoring scenarios |

Do not author later chapters until Chapter 01's style, narration, diagram accuracy, and player behavior are approved.

## Chapter 01 storyboard — Làm quen sân cầu lông

Approximate duration: 3–4 minutes. Keep each beat focused on one teaching point.

### Beat 1 — Opening
Narration intent: Welcome the learner. Explain that understanding the court makes it easier to move safely, follow the shuttle, and understand the referee's calls.

Visual: A clean top-down badminton court appears on a dark navy background. The court is initially unlabelled.

Interaction: Ask the learner to tap the net. Reveal the net label and a short explanation.

### Beat 2 — Court orientation
Narration intent: Explain that the court is divided by a net and has marked boundary lines. The learner should orient themselves before the rally starts.

Visual: Highlight the two halves in sequence; then illuminate the center line and outer boundary lines.

Interaction: Ask the learner to identify the two halves of the court. Accept either half as a valid tap and explain that each side is a player's/team's playing area.

### Beat 3 — Singles and doubles
Narration intent: Explain that singles and doubles use different boundary markings in relevant phases of play. Do not imply that every outer line is always in or always out.

Visual: Toggle between a singles court overlay and a doubles court overlay. Use distinct patterns and labels, not color alone.

Interaction: Ask the learner to switch the overlay and identify which boundary markings change. The explanation must match the current BWF Laws of Badminton and be checked by a qualified reviewer before publication.

### Beat 4 — Equipment
Narration intent: Introduce the racket and shuttlecock and explain that equipment should be checked before play.

Visual: Original vector illustration of a racket and feather shuttlecock; callouts point to the handle, stringed area, frame, cork base, and feathers.

Interaction: Tap a part to reveal its name. Do not include unsupported equipment specifications.

### Beat 5 — Quick check
Question 1: "Bộ phận nào chia sân thành hai nửa?"
- Correct: Lưới.
- Explanation: The net separates the two sides of the court.

Question 2: "Có thể dùng cùng một đường biên cho mọi tình huống đánh đơn và đánh đôi không?"
- Correct: Không.
- Explanation: The applicable boundary markings depend on singles/doubles and the phase of play. Refer to the approved court diagram.

### Beat 6 — Recap
Narration intent: Recap net, court halves, boundary markings, racket, and shuttlecock. Encourage the learner to identify the court markings before joining a match.

Visual: Reassemble the complete labelled court and equipment.

End practice: The learner taps the net, both court halves, and the racket in sequence. Grade each selection deterministically and explain missed items.

## Research and review checklist

Before publishing Chapter 01:
- Obtain and record the current official BWF Laws of Badminton source and edition/date.
- Verify every court line, singles/doubles overlay, and label against the official court diagram.
- Verify all rules language with a badminton subject-matter reviewer.
- Use original vector artwork or assets with documented redistribution rights.
- Ensure the chapter does not teach a TOPKEY-specific operating process as an official BWF rule.
- Add source metadata, reviewer, and last-reviewed date to the book's contents/source notes.

## Papermorph authoring prompt

After Papermorph is installed in the isolated authoring workspace, start with:

```text
/papermorph

Create a Vietnamese narrated interactive web lesson book from this pilot brief:
docs/academy/pilots/badminton-player-basics.md

Audience: TOPKEY employees and first-time recreational badminton players.
Start with Chapter 01 only. Do not generate the remaining chapters yet.
Use original diagrams and animations; do not copy pages or diagrams from copyrighted books.
Use the TOPKEY navy / court-green visual direction in this brief.
Include synchronized Vietnamese narration and captions, two quick checks, and the final tap-to-identify practice.
Keep official rules provisional until the BWF source and a badminton reviewer confirm every court marking and statement.
Generate the first cut, then run the complete visual, timing, accessibility, and browser review before asking for approval.
```

## Approval gate

This pilot is not approved for publication until:
- The owner reviews the complete chapter in the Papermorph player.
- A badminton subject-matter reviewer verifies the court diagram and rules.
- Narration, captions, quiz grading, keyboard interaction, reduced motion, and mobile layout pass review.
- No real TOPKEY employee or production tournament data appears in the book.
