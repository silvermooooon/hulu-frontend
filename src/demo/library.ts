import { libraryKey, type LibraryRef, type LibraryService, type LibraryState, type Resource } from '../library/model'
import { createSource } from '../data/source'

const spaces = [
  { name: '产品研发', group: '团队', color: '#91a9bf', date: '昨天', docs: [
    ['本周项目进度', '林清', `主聊天和文件预览已开放内部体验。本周重点看同事能否从一条引用找到原文，再回到讨论。

## 本周进展

- **聊天**　主聊天和旁聊都能引用回复，切换对话时保留各自的草稿。
- **文件**　桌面端可以并排看文档和聊天，手机端关闭预览后回到原会话。
- **访谈**　计划访谈 5 位同事，已完成 3 位，另 2 位待约。

## 需要确认

已访谈的三位同事都提到，打开长文档后还要重新找被引用的段落。我们准备对比两个入口，一个定位到文件开头，一个直接定位到原段落。

## 周五复测

1. 陈竹准备两版原型，使用同一份周报和同一条引用。
2. 林清记录找到原文所需的时间、回退次数和同事的原话。
3. 下午评审复测结果，决定下周是否优先做段落定位。`],
    ['访谈提纲', '陈竹', `本轮计划访谈 **5 位同事**，已访谈 3 位，另 2 位待约。周五复测时，每人预留 20 分钟。

## 开场 · 3 分钟

请回想最近一次在聊天里查阅同事发来的文件。当时想确认什么？还记得是怎么找到那段内容的吗？

## 现场操作 · 12 分钟

请对方边操作边说出想法。先观察，不提示入口位置。

1. 找到项目组上周讨论进度的那段对话。
2. 打开周报，核对同事引用的交付日期。
3. 回到聊天，引用原消息回复核对结果。

## 回顾 · 5 分钟

- 哪一步花的时间最长？当时预期点开后会看到什么？
- 如果隔天再回来，你会从哪里继续这次讨论？

## 周五记录

分别记录两版原型的查找用时、首次点击位置和回退次数。每次停顿留一句原话，访谈结束后再补充观察结论。`],
  ] },
  { name: '模型评估', group: '项目', color: '#9bb4a4', date: '昨天', docs: [
    ['模型能力对比', 'Samuel', `两组模型使用同一批样本与提示词，保留每次运行的完整输出。

## 评审重点

- **多轮问答**　追问后是否沿用前文已确认的条件。
- **长文档摘要**　是否遗漏负责人、数字或截止日期。
- **表格提取**　逐行核对金额、单位和空值。

下一轮分别记录首字延迟和总耗时，排队时间的统计方式在评审前确认。`],
    ['长文档样本清单', '林清', `首批共 **6 份** 文档，周一与 Samuel 一起评审。

## 样本分组

1. 产品周报两份，核对百分比与交付日期。
2. 会议纪要两份，区分讨论建议和已确认的决定。
3. 项目复盘两份，检查原因与改进措施是否对应。

评审前请为每个关键事实标出原文段落，方便有争议时复核。`],
  ] },
  { name: '设计协作', group: '团队', color: '#b0a7c7', date: '12 月 25 日', docs: [
    ['文件卡片规范', '陈竹', `文件卡片首先要让读者认出文件，再决定是否打开。

## 展示规则

- 文件名最多展示两行，类型独占一行。
- Markdown 预览保留标题、列表和代码格式。
- 暂无预览时保留文件名、类型图标和打开入口。

点击缩略图或名称都进入同一份文件。关闭后回到原消息。`],
    ['窄窗口体验走查', '陈竹', `用手机竖屏和桌面窄分栏各走一遍，先在输入框保留一行草稿。

## 检查步骤

1. 引用一条长消息，确认输入框仍能编辑。
2. 打开附件，检查文件标题、更多菜单和关闭按钮。
3. 关闭文件，核对聊天位置、引用对象和草稿内容。

发现遮挡时，附上窗口宽度和复现步骤。`],
  ] },
  { name: '新同事入职指南', group: '项目', color: '#d3ae84', date: '12 月 24 日', docs: [
    ['第一周清单', '林清', `第一周先熟悉团队如何协作，再试着独立完成一件小事。

## 建议安排

1. 周一阅读团队手册，和搭档约一次短聊。
2. 周二参加一次项目讨论，找到对应的资料和决策记录。
3. 周三到周四挑一项小任务，和负责人确认完成标准。
4. 周五展示结果，记下还需要帮助的地方。`],
    ['团队协作时间', 'Samuel', `## 每周安排

- **周一上午**　确认本周计划、负责人和需要配合的事项。
- **周五下午**　轮流分享进展，演示已完成的工作。

## 异步讨论

请附上相关文档，写明需要谁确认、希望何时收到回复。讨论有结果后，把结论补到原消息下方。`],
  ] },
]

const samples:Resource[] = spaces.flatMap(({name,group,date,color,docs},i)=>{
  const space:Resource = {id:'space-'+i,kind:'空间',name,group,date,color,cover:([undefined,'bars','shapes','hills'] as const)[i],created:[1,3,2,0][i],modified:4-i}
  return [space,...docs.map(([title,author,body],index):Resource=>({
    ...space,id:space.id+'-'+index,parent:space.id,kind:'文档',name:title,group:author,body,
  }))]
})

const without = (refs:LibraryRef[],target:LibraryRef)=>refs.filter(other=>libraryKey(other)!==libraryKey(target))
const first = (refs:LibraryRef[],target:LibraryRef)=>[target,...without(refs,target)]

export function demoLibrary():LibraryService {
  const state = createSource<LibraryState>({
    items:samples,pinned:[],recent:samples.filter(item=>item.kind==='空间').map(item=>item.id),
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
        ...input,id:crypto.randomUUID(),color:parent?.color || '#819bcc',date:'刚刚',created:now,modified:now,
      }
      const items = data.items.map(entry=>entry.id===item.parent ? {...entry,date:'刚刚',modified:now} : entry)
      state.set({...data,items:[item,...items],recent:first(data.recent,item.id)})
      return item
    },
  }
}
