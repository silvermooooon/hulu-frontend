import { libraryKey, type LibraryRef, type LibraryService, type LibraryState, type Resource } from '../library/model'
import { createSource } from '../data/source'

const spaces = [
  { name: 'Product engineering', group: 'Team', color: '#91a9bf', date: 'Yesterday', docs: [
    ['Weekly project progress', 'Quinn Lin', `Main chat and file previews are now available for internal testing. This week, we’re checking whether teammates can follow a citation to the original passage and return to the discussion.

## This week

- **Chat** Main chat and side chats both support quoted replies, and each draft stays with its conversation when you switch chats.
- **Files** On desktop, documents can sit beside chat. On phones, closing a preview returns you to the original conversation.
- **Interviews** We planned to talk with five teammates. Three interviews are complete, and two still need to be scheduled.

## Questions to resolve

All three interview participants said they had to find a cited passage again after opening a long document. We’ll compare two entry points: one opens the beginning of the file, while the other jumps to the original passage.

## Friday retest

1. Zoe Chen will prepare two prototypes using the same weekly report and citation.
2. Quinn Lin will record how long it takes to find the source, how many times people back out, and what they say.
3. We’ll review the results in the afternoon and decide whether passage links should be a priority next week.`],
    ['Interview guide', 'Zoe Chen', `We plan to interview **five teammates** this round. Three interviews are complete, and two remain to be scheduled. Reserve 20 minutes for each person on Friday.

## Introduction · 3 minutes

Think about the last time you looked up a file a teammate shared in chat. What were you trying to confirm? Do you remember how you found that part of the file?

## Hands-on tasks · 12 minutes

Ask the participant to think aloud while they work. Observe first; don’t point out where to start.

1. Find last week’s conversation about the project’s progress.
2. Open the weekly report and check the delivery date in a teammate’s citation.
3. Return to chat and reply to the original message with the result.

## Wrap-up · 5 minutes

- Which step took the longest? What did you expect to see after clicking?
- If you came back the next day, where would you pick up the discussion?

## Friday notes

For both prototypes, record lookup time, the first place each person clicks, and the number of times they back out. Write down one direct quote for each pause, then add your observations after the interview.`],
  ] },
  { name: 'Model evaluation', group: 'Project', color: '#9bb4a4', date: 'Yesterday', docs: [
    ['Model capabilities comparison', 'Samuel', `Both model groups use the same sample set and prompts. Keep the full output from every run.

## Review focus

- **Multi-turn questions** Does the model keep using conditions confirmed earlier in the conversation?
- **Long document summaries** Does it leave out an owner, number, or deadline?
- **Table extraction** Check each row for amounts, units, and empty values.

For the next round, record time to first token and total response time separately. Agree on how queue time is counted before the review.`],
    ['Long document sample list', 'Quinn Lin', `The first batch has **six documents**. Review them with Samuel on Monday.

## Sample groups

1. Two product weekly reports: check percentages and delivery dates.
2. Two sets of meeting notes: distinguish discussion ideas from confirmed decisions.
3. Two project retrospectives: check that each cause matches its proposed improvement.

Before the review, mark the source passage for each key fact so it’s easy to verify anything in dispute.`],
  ] },
  { name: 'Design collaboration', group: 'Team', color: '#b0a7c7', date: 'Dec 25', docs: [
    ['File card guidelines', 'Zoe Chen', `A file card should help readers recognize a file before they decide whether to open it.

## Display rules

- Show a file name on no more than two lines, with its type on a separate line.
- Keep headings, lists, and code formatting in Markdown previews.
- When there’s no preview, keep the file name, type icon, and open action visible.

Clicking the thumbnail or name should open the same file. Closing it should return to the original message.`],
    ['Narrow window review', 'Zoe Chen', `Test on a phone in portrait orientation and in a narrow desktop split view. Start with a one-line draft in the input field.

## Steps

1. Quote a long message and confirm the input field is still editable.
2. Open an attachment and check its title, more menu, and close button.
3. Close the file and verify the chat position, quoted message, and draft.

If something is obscured, include the window width and steps to reproduce it.`],
  ] },
  { name: 'New teammate guide', group: 'Project', color: '#d3ae84', date: 'Dec 24', docs: [
    ['First week checklist', 'Quinn Lin', `Start by learning how the team works together, then try completing one small task on your own.

## Suggested plan

1. On Monday, read the team handbook and schedule a quick chat with your buddy.
2. On Tuesday, join a project discussion and find its related documents and decision notes.
3. On Wednesday or Thursday, pick a small task and confirm the completion criteria with its owner.
4. On Friday, share your result and note where you still need help.`],
    ['Team collaboration schedule', 'Samuel', `## Weekly schedule

- **Monday morning** Confirm this week’s plan, owners, and dependencies.
- **Friday afternoon** Take turns sharing progress and showing completed work.

## Async discussions

Attach the relevant document, say who needs to weigh in, and include a preferred response time. Once the discussion reaches a decision, add the conclusion below the original message.`],
  ] },
]

const samples:Resource[] = spaces.flatMap(({name,group,date,color,docs},i)=>{
  const space:Resource = {id:'space-'+i,kind:'Space',name,group,date,color,cover:([undefined,'bars','shapes','hills'] as const)[i],created:[1,3,2,0][i],modified:4-i}
  return [space,...docs.map(([title,author,body],index):Resource=>({
    ...space,id:space.id+'-'+index,parent:space.id,kind:'Document',name:title,group:author,body,
  }))]
})

const without = (refs:LibraryRef[],target:LibraryRef)=>refs.filter(other=>libraryKey(other)!==libraryKey(target))
const first = (refs:LibraryRef[],target:LibraryRef)=>[target,...without(refs,target)]

export function demoLibrary():LibraryService {
  const state = createSource<LibraryState>({
    items:samples,pinned:[],recent:samples.filter(item=>item.kind==='Space').map(item=>item.id),
  })
  return {
    ...state,
    async recent(target) {
      const data = state.getSnapshot()
      state.set({...data,recent:first(data.recent,target)})
    },
    async pin(target,pinned) {
      const data = state.getSnapshot()
      state.set({...data,pinned:pinned?first(data.pinned,target):without(data.pinned,target)})
    },
    async remove(ids) {
      const data = state.getSnapshot()
      const items = data.items.filter(item=>!ids.includes(item.id) && !(item.parent && ids.includes(item.parent)))
      const removed = new Set(data.items.filter(item=>!items.includes(item)).map(item=>item.id))
      const keep = (ref:LibraryRef)=>typeof ref!=='string'||!removed.has(ref)
      state.set({items,pinned:data.pinned.filter(keep),recent:data.recent.filter(keep)})
    },
    async create(input) {
      const data = state.getSnapshot()
      const now = Date.now()
      const parent = data.items.find(item=>item.id===input.parent)
      const item:Resource = {
        ...input,id:crypto.randomUUID(),color:parent?.color || '#819bcc',date:'Just now',created:now,modified:now,
      }
      const items = data.items.map(entry=>entry.id===item.parent ? {...entry,date:'Just now',modified:now} : entry)
      state.set({...data,items:[item,...items],recent:first(data.recent,item.id)})
      return item
    },
  }
}
