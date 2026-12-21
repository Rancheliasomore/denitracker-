import { useState } from 'react'
import {
  LayoutDashboard, Users, ReceiptText, CreditCard, MessageCircle,
  BarChart3, Crown, Settings, LogOut, Bell, Search, Plus, ChevronDown,
  TrendingUp, AlertCircle, ArrowUpRight, MoreHorizontal,
  Download, Check, X, Menu, Building2,
  WalletCards, Printer
} from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import './App.css'

type Customer = { id:number; name:string; phone:string; email:string; notes:string; added:string }
type Debt = { id:number; customerId:number; description:string; amount:number; paid:number; due:string; created:string; notes:string }
type Payment = { id:number; customerId:number; debtId:number; amount:number; method:string; date:string; notes:string }
type View = 'Dashboard'|'Customers'|'Debts'|'Payments'|'Reminders'|'Reports'|'Subscription'|'Settings'

const seedCustomers: Customer[] = [
  { id:1,name:'James Mwangi',phone:'0712 345 678',email:'james@example.com',notes:'Prefers WhatsApp',added:'2026-12-02' },
  { id:2,name:'Mary Njeri',phone:'0798 456 123',email:'',notes:'Salon supplies',added:'2026-12-01' },
  { id:3,name:'Peter Kamau',phone:'0733 219 456',email:'',notes:'',added:'2026-11-28' },
  { id:4,name:'Grace Wambui',phone:'0722 998 451',email:'',notes:'Pays weekly',added:'2026-11-25' },
]
const seedDebts: Debt[] = [
  { id:1,customerId:1,description:'Office chair',amount:8500,paid:3500,due:'2026-12-15',created:'2026-11-20',notes:'' },
  { id:2,customerId:2,description:'Hair and beauty products',amount:4200,paid:4200,due:'2026-12-10',created:'2026-12-01',notes:'' },
  { id:3,customerId:3,description:'Laptop stand',amount:6800,paid:1300,due:'2026-12-18',created:'2026-12-03',notes:'' },
  { id:4,customerId:4,description:'Home furniture deposit',amount:12000,paid:2000,due:'2026-12-08',created:'2026-11-24',notes:'' },
]
const seedPayments: Payment[] = [
  { id:1,customerId:1,debtId:1,amount:3500,method:'M-Pesa',date:'2026-12-18',notes:'' },
  { id:2,customerId:2,debtId:2,amount:4200,method:'Cash',date:'2026-12-17',notes:'' },
  { id:3,customerId:3,debtId:3,amount:1300,method:'Bank transfer',date:'2026-12-16',notes:'' },
  { id:4,customerId:4,debtId:4,amount:2000,method:'M-Pesa',date:'2026-12-15',notes:'' },
]
const chartSeed = [
  { day:'14 Dec', amount:12000 },{ day:'15 Dec', amount:18500 },{ day:'16 Dec', amount:14200 },
  { day:'17 Dec', amount:27800 },{ day:'18 Dec', amount:23400 },{ day:'19 Dec', amount:31500 },{ day:'Today', amount:28400 },
]

const money = (n:number) => `KSh ${n.toLocaleString('en-KE')}`
const initials = (name:string) => name.split(' ').map(x=>x[0]).join('').slice(0,2).toUpperCase()

function App() {
  const [view,setView] = useState<View>('Dashboard')
  const [mobileNav,setMobileNav] = useState(false)
  const [modal,setModal] = useState<'customer'|'debt'|'payment'|null>(null)
  const [customers,setCustomers] = useState<Customer[]>(() => JSON.parse(localStorage.getItem('dt-customers')||'null') || seedCustomers)
  const [debts,setDebts] = useState<Debt[]>(() => JSON.parse(localStorage.getItem('dt-debts')||'null') || seedDebts)
  const [payments,setPayments] = useState<Payment[]>(() => JSON.parse(localStorage.getItem('dt-payments')||'null') || seedPayments)
  const [search,setSearch] = useState('')
  const [toast,setToast] = useState('')

  const persist = (nextCustomers=customers,nextDebts=debts,nextPayments=payments) => {
    localStorage.setItem('dt-customers',JSON.stringify(nextCustomers))
    localStorage.setItem('dt-debts',JSON.stringify(nextDebts))
    localStorage.setItem('dt-payments',JSON.stringify(nextPayments))
  }
  const notify = (text:string) => { setToast(text); window.setTimeout(()=>setToast(''),3000) }

  const outstanding = debts.reduce((sum,d)=>sum+(d.amount-d.paid),0)
  const collected = payments.reduce((sum,p)=>sum+p.amount,0)
  const overdue = debts.filter(d=>d.amount>d.paid && d.due < '2026-12-19').reduce((sum,d)=>sum+d.amount-d.paid,0)

  const navItems: {name:View;icon:any}[] = [
    {name:'Dashboard',icon:LayoutDashboard},{name:'Customers',icon:Users},{name:'Debts',icon:ReceiptText},
    {name:'Payments',icon:CreditCard},{name:'Reminders',icon:MessageCircle},{name:'Reports',icon:BarChart3},
    {name:'Subscription',icon:Crown},{name:'Settings',icon:Settings},
  ]

  const openReminder = (customer:Customer,debt?:Debt) => {
    const balance = debt ? debt.amount-debt.paid : debts.filter(d=>d.customerId===customer.id).reduce((s,d)=>s+d.amount-d.paid,0)
    const due = debt?.due || 'soon'
    const message = `Hello ${customer.name.split(' ')[0]},\n\nThis is a friendly payment reminder from Kijani Supplies.\nYour outstanding balance is KSh ${balance.toLocaleString('en-KE')}.\nYour payment was due on ${due}.\nPlease make your payment at your earliest convenience.\nThank you for your continued support!`
    window.open(`https://wa.me/${customer.phone.replace(/\D/g,'').replace(/^0/,'254')}?text=${encodeURIComponent(message)}`,'_blank')
  }

  const addCustomer = (e:any) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const next=[...customers,{id:Date.now(),name:String(fd.get('name')),phone:String(fd.get('phone')),email:String(fd.get('email')||''),notes:String(fd.get('notes')||''),added:new Date().toISOString().slice(0,10)}]
    setCustomers(next); persist(next,debts,payments); setModal(null); notify('Customer added successfully')
  }
  const addDebt = (e:any) => {
    e.preventDefault()
    const fd=new FormData(e.currentTarget)
    const next=[...debts,{id:Date.now(),customerId:Number(fd.get('customer')),description:String(fd.get('description')),amount:Number(fd.get('amount')),paid:0,due:String(fd.get('due')),created:new Date().toISOString().slice(0,10),notes:String(fd.get('notes')||'')}]
    setDebts(next); persist(customers,next,payments); setModal(null); notify('Debt recorded successfully')
  }
  const addPayment=(e:any)=>{
    e.preventDefault()
    const fd=new FormData(e.currentTarget); const debtId=Number(fd.get('debt')); const amount=Number(fd.get('amount'))
    const debt=debts.find(d=>d.id===debtId); if(!debt) return
    if(amount<=0 || amount>debt.amount-debt.paid){notify('Payment exceeds the outstanding balance'); return}
    const nextDebts=debts.map(d=>d.id===debtId?{...d,paid:d.paid+amount}:d)
    const nextPayments=[...payments,{id:Date.now(),customerId:debt.customerId,debtId,amount,method:String(fd.get('method')),date:String(fd.get('date')),notes:String(fd.get('notes')||'')}]
    setDebts(nextDebts); setPayments(nextPayments); persist(customers,nextDebts,nextPayments); setModal(null); notify('Payment recorded successfully')
  }

  const filteredCustomers=customers.filter(c=>`${c.name} ${c.phone}`.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav?'open':''}`}>
        <div className="brand"><div className="brand-mark"><ReceiptText size={20}/></div><span>DeniTracker</span></div>
        <nav>
          {navItems.map(item=>{const Icon=item.icon; return <button key={item.name} className={view===item.name?'active':''} onClick={()=>{setView(item.name);setMobileNav(false)}}><Icon size={19}/><span>{item.name}</span></button>})}
        </nav>
        <button className="logout"><LogOut size={19}/><span>Logout</span></button>
      </aside>
      {mobileNav && <div className="nav-backdrop" onClick={()=>setMobileNav(false)}/>}

      <main>
        <header className="topbar">
          <button className="mobile-menu" onClick={()=>setMobileNav(true)} aria-label="Open menu"><Menu size={22}/></button>
          <div className="topbar-title"><h1>{view}</h1></div>
          <div className="top-actions">
            <button className="icon-btn"><Bell size={19}/><i/></button>
            <div className="profile"><div className="avatar">KM</div><div><strong>Kijani Supplies</strong><span>Business account</span></div><ChevronDown size={16}/></div>
          </div>
        </header>

        <div className="content">
          {view==='Dashboard' && <Dashboard outstanding={outstanding} collected={collected} overdue={overdue} customers={customers} debts={debts} payments={payments} setModal={setModal} openReminder={openReminder}/>}
          {view==='Customers' && <Customers customers={filteredCustomers} search={search} setSearch={setSearch} debts={debts} setModal={setModal} openReminder={openReminder}/>}
          {view==='Debts' && <Debts debts={debts} customers={customers} setModal={setModal} openReminder={openReminder}/>}
          {view==='Payments' && <Payments payments={payments} customers={customers} debts={debts} setModal={setModal}/>}
          {view==='Reminders' && <Reminders customers={customers} debts={debts} openReminder={openReminder}/>}
          {view==='Reports' && <Reports outstanding={outstanding} collected={collected} overdue={overdue} debts={debts} customers={customers} payments={payments}/>}
          {view==='Subscription' && <Subscription/>}
          {view==='Settings' && <SettingsPage/>}
        </div>
      </main>

      {modal && <Modal title={modal==='customer'?'Add new customer':modal==='debt'?'Record a debt':'Record a payment'} onClose={()=>setModal(null)}>
        {modal==='customer' && <form className="form-grid" onSubmit={addCustomer}>
          <label>Full name<input name="name" required placeholder="e.g. James Mwangi"/></label>
          <label>Phone number<input name="phone" required placeholder="0712 345 678"/></label>
          <label>Email <span>(optional)</span><input name="email" type="email" placeholder="james@example.com"/></label>
          <label>Notes <span>(optional)</span><textarea name="notes" placeholder="Add any useful details"/></label>
          <div className="form-actions"><button type="button" className="btn-secondary" onClick={()=>setModal(null)}>Cancel</button><button className="btn-primary">Add customer</button></div>
        </form>}
        {modal==='debt' && <form className="form-grid" onSubmit={addDebt}>
          <label>Customer<select name="customer" required><option value="">Select customer</option>{customers.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label>Description<input name="description" required placeholder="Product or service"/></label>
          <label>Original amount<div className="input-prefix"><b>KSh</b><input name="amount" type="number" min="1" required placeholder="0"/></div></label>
          <label>Payment due date<input name="due" type="date" required/></label>
          <label>Notes <span>(optional)</span><textarea name="notes" placeholder="Optional notes"/></label>
          <div className="form-actions"><button type="button" className="btn-secondary" onClick={()=>setModal(null)}>Cancel</button><button className="btn-primary">Record debt</button></div>
        </form>}
        {modal==='payment' && <form className="form-grid" onSubmit={addPayment}>
          <label>Debt / customer<select name="debt" required><option value="">Select debt</option>{debts.filter(d=>d.amount>d.paid).map(d=><option key={d.id} value={d.id}>{customers.find(c=>c.id===d.customerId)?.name} — {d.description}</option>)}</select></label>
          <label>Payment amount<div className="input-prefix"><b>KSh</b><input name="amount" type="number" min="1" required placeholder="0"/></div></label>
          <label>Payment method<select name="method"><option>M-Pesa</option><option>Cash</option><option>Bank transfer</option><option>Other</option></select></label>
          <label>Payment date<input name="date" type="date" defaultValue="2026-12-19" required/></label>
          <label>Notes <span>(optional)</span><textarea name="notes"/></label>
          <div className="form-actions"><button type="button" className="btn-secondary" onClick={()=>setModal(null)}>Cancel</button><button className="btn-primary">Record payment</button></div>
        </form>}
      </Modal>}
      {toast && <div className="toast"><Check size={18}/>{toast}</div>}
    </div>
  )
}

function Modal({title,onClose,children}:{title:string;onClose:()=>void;children:any}) {
  return <div className="modal-backdrop"><div className="modal"><div className="modal-head"><h2>{title}</h2><button onClick={onClose}><X size={20}/></button></div>{children}</div></div>
}

function Dashboard({outstanding,collected,overdue,customers,debts,payments,setModal,openReminder}:any) {
  const recent=[...payments].reverse().slice(0,4)
  const overdueDebts=debts.filter((d:Debt)=>d.amount>d.paid && d.due<'2026-12-19')
  return <>
    <div className="page-heading"><div><p>Friday, 19 December 2026</p><h2>Good morning, Kevin</h2></div><div className="heading-actions"><button className="btn-secondary" onClick={()=>setModal('customer')}><Users size={17}/>Add customer</button><button className="btn-primary" onClick={()=>setModal('payment')}><Plus size={18}/>Record payment</button></div></div>
    <div className="stat-grid">
      <Stat label="Total debt" value={money(outstanding)} icon={WalletCards} tone="navy" change="+12.5%"/>
      <Stat label="Total collected" value={money(collected)} icon={TrendingUp} tone="green" change="+8.2%"/>
      <Stat label="Overdue debt" value={money(overdue)} icon={AlertCircle} tone="red" change="This month"/>
      <Stat label="Total customers" value={String(customers.length)} icon={Users} tone="purple" change="+2 this month"/>
    </div>
    <div className="dashboard-grid">
      <section className="card chart-card"><div className="card-head"><div><h3>Collections overview</h3><p>Payments collected in the last 7 days</p></div><button className="period-btn">Last 7 days <ChevronDown size={14}/></button></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartSeed} margin={{top:10,right:8,left:-18,bottom:0}}><defs><linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#1e9b6a" stopOpacity={0.18}/><stop offset="95%" stopColor="#1e9b6a" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f2"/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fontSize:11,fill:'#8b96a4'}}/><YAxis axisLine={false} tickLine={false} tick={{fontSize:11,fill:'#8b96a4'}}/><Tooltip formatter={(v:any)=>money(Number(v))}/><Area type="monotone" dataKey="amount" stroke="#178a5b" strokeWidth={3} fill="url(#colorAmount)"/></AreaChart></ResponsiveContainer></div></section>
      <section className="card debt-card"><div className="card-head"><div><h3>Overdue payments</h3><p>{overdueDebts.length} customers need attention</p></div><button className="text-btn">View all</button></div><div className="overdue-list">{overdueDebts.slice(0,3).map((d:Debt)=>{const c=customers.find((x:Customer)=>x.id===d.customerId);return <div className="overdue-row" key={d.id}><div className="customer-avatar">{initials(c?.name||'?')}</div><div className="overdue-info"><strong>{c?.name}</strong><span>{d.description}</span></div><div className="overdue-meta"><strong>{money(d.amount-d.paid)}</strong><span>{d.due}</span></div><button className="remind-btn" onClick={()=>openReminder(c,d)}><MessageCircle size={16}/></button></div>})}</div></section>
    </div>
    <div className="bottom-grid">
      <section className="card"><div className="card-head"><div><h3>Recent transactions</h3></div><button className="text-btn">View all <ArrowUpRight size={14}/></button></div><div className="transaction-list">{recent.map((p:Payment)=>{const c=customers.find((x:Customer)=>x.id===p.customerId);return <div className="transaction" key={p.id}><div className="transaction-icon"><CreditCard size={17}/></div><div><strong>{c?.name}</strong><span>{p.method} · {p.date}</span></div><b className="positive">+{money(p.amount)}</b></div>})}</div></section>
      <section className="card"><div className="card-head"><div><h3>Upcoming deadlines</h3></div><button className="text-btn">View all</button></div><div className="deadline-list">{debts.filter((d:Debt)=>d.amount>d.paid).slice(0,3).map((d:Debt)=>{const c=customers.find((x:Customer)=>x.id===d.customerId);return <div className="deadline-row" key={d.id}><div className="date-box"><b>{d.due.slice(-2)}</b><span>{new Date(d.due).toLocaleString('en',{month:'short'})}</span></div><div><strong>{c?.name}</strong><span>{d.description}</span></div><b>{money(d.amount-d.paid)}</b></div>})}</div></section>
    </div>
  </>
}

function Stat({label,value,icon:Icon,tone,change}:any){
  return <div className="stat-card"><div className="stat-top"><div className={`stat-icon ${tone}`}><Icon size={20}/></div><button><MoreHorizontal size={18}/></button></div><span>{label}</span><strong>{value}</strong><small className={tone==='green'?'good':''}><TrendingUp size={13}/>{change}</small></div>
}

function Customers({customers,search,setSearch,debts,setModal,openReminder}:any){
  return <><div className="page-heading"><div><p>Manage your customer directory</p><h2>Customers</h2></div><button className="btn-primary" onClick={()=>setModal('customer')}><Plus size={18}/>Add customer</button></div>
  <section className="card list-card"><div className="table-tools"><div className="search-box"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name or phone number"/></div><button className="btn-secondary">Filters</button></div>
  <div className="customer-table"><div className="table-head"><span>Customer</span><span>Phone</span><span>Outstanding</span><span>Status</span><span/></div>{customers.map((c:Customer)=>{const balance=debts.filter((d:Debt)=>d.customerId===c.id).reduce((s:number,d:Debt)=>s+d.amount-d.paid,0);return <div className="customer-row" key={c.id}><div className="person"><div className="customer-avatar">{initials(c.name)}</div><div><strong>{c.name}</strong><span>Added {c.added}</span></div></div><span>{c.phone}</span><strong>{money(balance)}</strong><span className={`status ${balance?'overdue':'paid'}`}>{balance?'Outstanding':'Settled'}</span><button className="remind-btn" onClick={()=>openReminder(c)}><MessageCircle size={16}/></button></div>})}</div></section></>
}

function Debts({debts,customers,setModal,openReminder}:any){
  return <><div className="page-heading"><div><p>Track money owed to your business</p><h2>Debts</h2></div><button className="btn-primary" onClick={()=>setModal('debt')}><Plus size={18}/>Record debt</button></div><section className="card list-card"><div className="table-tools"><div className="search-box"><Search size={17}/><input placeholder="Search debts"/></div><button className="btn-secondary">All statuses <ChevronDown size={14}/></button></div><div className="debt-table"><div className="table-head"><span>Customer</span><span>Description</span><span>Due date</span><span>Balance</span><span>Status</span><span/></div>{debts.map((d:Debt)=>{const c=customers.find((x:Customer)=>x.id===d.customerId);const balance=d.amount-d.paid;const status=balance===0?'Paid':d.due<'2026-12-19'?'Overdue':d.paid?'Partial':'Unpaid';return <div className="debt-row" key={d.id}><div className="person"><div className="customer-avatar">{initials(c?.name||'?')}</div><strong>{c?.name}</strong></div><span>{d.description}</span><span>{d.due}</span><strong>{money(balance)}</strong><span className={`status ${status.toLowerCase().replace(' ','')}`}>{status}</span><button className="remind-btn" onClick={()=>openReminder(c,d)}><MessageCircle size={16}/></button></div>})}</div></section></>
}

function Payments({payments,customers,setModal}:any){
  return <><div className="page-heading"><div><p>Complete payment history</p><h2>Payments</h2></div><button className="btn-primary" onClick={()=>setModal('payment')}><Plus size={18}/>Record payment</button></div><section className="card list-card"><div className="table-tools"><div className="search-box"><Search size={17}/><input placeholder="Search payments"/></div><button className="btn-secondary"><Download size={16}/>Export CSV</button></div><div className="payment-table"><div className="table-head"><span>Customer</span><span>Date</span><span>Method</span><span>Amount</span><span>Receipt</span></div>{[...payments].reverse().map((p:Payment)=>{const c=customers.find((x:Customer)=>x.id===p.customerId);return <div className="payment-row" key={p.id}><div className="person"><div className="customer-avatar">{initials(c?.name||'?')}</div><strong>{c?.name}</strong></div><span>{p.date}</span><span>{p.method}</span><strong className="positive">{money(p.amount)}</strong><button className="text-btn"><Printer size={15}/>Receipt</button></div>})}</div></section></>
}

function Reminders({customers,debts,openReminder}:any){
  return <><div className="page-heading"><div><p>Prepare and open WhatsApp reminders</p><h2>Payment reminders</h2></div></div><section className="reminder-grid">{debts.filter((d:Debt)=>d.amount>d.paid).map((d:Debt)=>{const c=customers.find((x:Customer)=>x.id===d.customerId);const balance=d.amount-d.paid;return <div className="card reminder-card" key={d.id}><div className="person"><div className="customer-avatar">{initials(c?.name||'?')}</div><div><strong>{c?.name}</strong><span>{d.description}</span></div></div><div className="reminder-balance"><span>Outstanding</span><strong>{money(balance)}</strong></div><button className="whatsapp-btn" onClick={()=>openReminder(c,d)}><MessageCircle size={18}/>Send on WhatsApp</button></div>})}</section></>
}

function Reports({outstanding,collected,overdue,debts,customers,payments}:any){
  const recovery=outstanding+collected ? Math.round(collected/(outstanding+collected)*100):0
  return <><div className="page-heading"><div><p>Understand your business performance</p><h2>Reports</h2></div><button className="btn-secondary"><Download size={17}/>Export CSV</button></div><div className="stat-grid"><Stat label="Outstanding" value={money(outstanding)} icon={WalletCards} tone="navy" change="Current"/><Stat label="Collected" value={money(collected)} icon={TrendingUp} tone="green" change="All time"/><Stat label="Overdue" value={money(overdue)} icon={AlertCircle} tone="red" change="Needs attention"/><Stat label="Recovery rate" value={`${recovery}%`} icon={BarChart3} tone="purple" change="Debt recovered"/></div><div className="reports-grid"><section className="card"><div className="card-head"><h3>Top customers by payment</h3></div>{customers.slice(0,4).map((c:Customer,i:number)=>{const total=payments.filter((p:Payment)=>p.customerId===c.id).reduce((s:number,p:Payment)=>s+p.amount,0);return <div className="rank-row" key={c.id}><span>{i+1}</span><div className="customer-avatar">{initials(c.name)}</div><strong>{c.name}</strong><b>{money(total)}</b></div>})}</section><section className="card"><div className="card-head"><h3>Highest outstanding balances</h3></div>{debts.map((d:Debt)=>{const c=customers.find((x:Customer)=>x.id===d.customerId);return <div className="rank-row" key={d.id}><div className="customer-avatar">{initials(c?.name||'?')}</div><strong>{c?.name}</strong><b>{money(d.amount-d.paid)}</b></div>})}</section></div></>
}

function Subscription(){
  const plans=[
    {name:'Free',price:'KSh 0',limit:'10 customers',features:['Basic debt tracking','Payment records','Manual WhatsApp reminders'],current:true},
    {name:'Starter',price:'KSh 300',limit:'100 customers',features:['Unlimited debts','WhatsApp reminders','Basic reports']},
    {name:'Business',price:'KSh 700',limit:'Unlimited customers',features:['Advanced reports','Export reports','Custom reminders'],popular:true},
    {name:'Pro',price:'KSh 1,500',limit:'Unlimited customers',features:['Multiple staff','Advanced analytics','Priority support']},
  ]
  return <><div className="page-heading centered"><div><p>Choose a plan that fits your business</p><h2>Subscription plans</h2></div></div><div className="plans-grid">{plans.map(p=><div className={`plan-card ${p.popular?'popular':''}`} key={p.name}>{p.popular&&<div className="popular-label">Most popular</div>}<h3>{p.name}</h3><strong>{p.price}<span>/month</span></strong><p>{p.limit}</p><ul>{p.features.map(f=><li key={f}><Check size={15}/>{f}</li>)}</ul><button className={p.current?'btn-secondary':'btn-primary'}>{p.current?'Current plan':'Choose plan'}</button></div>)}</div><div className="integration-note"><AlertCircle size={18}/><div><strong>M-Pesa payments are not yet connected</strong><p>Add Daraja credentials to a secure server endpoint before activating paid subscriptions.</p></div></div></>
}

function SettingsPage(){
  return <><div className="page-heading"><div><p>Manage your business information</p><h2>Business settings</h2></div><button className="btn-primary">Save changes</button></div><div className="settings-grid"><section className="card settings-card"><h3>Business profile</h3><div className="logo-upload"><div className="logo-preview"><Building2 size={24}/></div><button className="btn-secondary">Change logo</button></div><div className="form-grid"><label>Business name<input defaultValue="Kijani Supplies"/></label><label>Business phone<input defaultValue="0711 234 567"/></label><label>Business email<input defaultValue="hello@kijanisupplies.co.ke"/></label><label>Location<input defaultValue="Nairobi, Kenya"/></label></div></section><section className="card settings-card"><h3>Payment details</h3><div className="form-grid"><label>M-Pesa Till / Paybill<input placeholder="Enter Till or Paybill number"/></label><label>Payment instructions<textarea defaultValue="Please pay via M-Pesa and keep your confirmation message."/></label><label>Default reminder message<textarea defaultValue="Hello {customer_name}, this is a friendly reminder from {business_name}. Your outstanding balance is {balance}."/></label></div></section></div></>
}

export default App
