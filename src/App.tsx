import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import {
  LayoutDashboard, Users, ReceiptText, CreditCard, MessageCircle,
  BarChart3, Crown, Settings, LogOut, Bell, Search, Plus, ChevronDown,
  TrendingUp, AlertCircle, ArrowUpRight, MoreHorizontal,
  Download, Check, X, Menu,
  WalletCards, Printer
} from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { supabase, supabaseConfigured } from './lib/supabase'
import './App.css'

type Customer = { id:number; name:string; phone:string; email:string; notes:string; added:string }
type Debt = { id:number; customerId:number; description:string; amount:number; paid:number; due:string; created:string; notes:string }
type Payment = { id:number; customerId:number; debtId:number; amount:number; method:string; date:string; notes:string }
type Business = { id:string; name:string; phone:string|null; email:string|null; location:string|null; currency:string; payment_instructions:string|null; mpesa_till_or_paybill:string|null; default_reminder_message:string|null }
type View = 'Dashboard'|'Customers'|'Debts'|'Payments'|'Reminders'|'Reports'|'Subscription'|'Settings'

const money = (n:number) => `KSh ${n.toLocaleString('en-KE')}`
const initials = (name:string) => name.split(' ').map(x=>x[0]).join('').slice(0,2).toUpperCase()
const dateKey = (date:Date) => {
  const localDate = new Date(date)
  localDate.setMinutes(localDate.getMinutes() - localDate.getTimezoneOffset())
  return localDate.toISOString().slice(0,10)
}
const today = () => dateKey(new Date())

function App() {
  const [view,setView] = useState<View>('Dashboard')
  const [mobileNav,setMobileNav] = useState(false)
  const [modal,setModal] = useState<'customer'|'debt'|'payment'|null>(null)
  const [session,setSession] = useState<Session|null>(null)
  const [currentDate] = useState(()=>new Date())
  const [authLoading,setAuthLoading] = useState(true)
  const [workspaceLoading,setWorkspaceLoading] = useState(true)
  const [business,setBusiness] = useState<Business|null>(null)
  const [customers,setCustomers] = useState<Customer[]>([])
  const [debts,setDebts] = useState<Debt[]>([])
  const [payments,setPayments] = useState<Payment[]>([])
  const [search,setSearch] = useState('')
  const [toast,setToast] = useState('')
  const [error,setError] = useState('')
  const notify = (text:string) => { setToast(text); window.setTimeout(()=>setToast(''),3000) }

  useEffect(() => {
    const client = supabase
    if (!client) return
    let active = true
    void client.auth.getSession().then(({data,error:sessionError}) => {
      if (!active) return
      if (sessionError) setError(sessionError.message)
      setSession(data.session)
      setWorkspaceLoading(Boolean(data.session))
      setAuthLoading(false)
    })
    const {data:{subscription}} = client.auth.onAuthStateChange((_event,nextSession) => {
      setSession(nextSession)
      setError('')
      setBusiness(null)
      setWorkspaceLoading(Boolean(nextSession))
      setCustomers([])
      setDebts([])
      setPayments([])
    })
    return () => { active = false; subscription.unsubscribe() }
  },[])

  useEffect(() => {
    const client = supabase
    if (!client || !session) return
    let active = true
    void client.from('businesses').select('*').eq('owner_id',session.user.id).order('created_at',{ascending:true}).limit(1).maybeSingle().then(({data,error:businessError}) => {
      if (!active) return
      if (businessError) {
        setError(businessError.message)
        setWorkspaceLoading(false)
        return
      }
      setBusiness(data)
      if (!data) {
        setWorkspaceLoading(false)
        return
      }
      void Promise.all([
        client.from('customers').select('*').eq('business_id',data.id).order('created_at',{ascending:false}),
        client.from('debts').select('*').eq('business_id',data.id).order('created_at',{ascending:false}),
        client.from('payments').select('*').eq('business_id',data.id).order('payment_date',{ascending:false}),
      ]).then(([customerResult,debtResult,paymentResult]) => {
        if (!active) return
        const loadError = customerResult.error || debtResult.error || paymentResult.error
        if (loadError) setError(loadError.message)
        else {
          setCustomers((customerResult.data || []).map(row=>({id:row.id,name:row.full_name,phone:row.phone,email:row.email||'',notes:row.notes||'',added:row.created_at.slice(0,10)})))
          setDebts((debtResult.data || []).map(row=>({id:row.id,customerId:row.customer_id,description:row.description,amount:row.original_amount,paid:row.amount_paid,due:row.due_date,created:row.created_at.slice(0,10),notes:row.notes||''})))
          setPayments((paymentResult.data || []).map(row=>({id:row.id,customerId:row.customer_id,debtId:row.debt_id,amount:row.amount,method:row.method,date:row.payment_date,notes:row.notes||''})))
        }
        setWorkspaceLoading(false)
      })
    })
    return () => { active = false }
  },[session])

  const outstanding = debts.reduce((sum,d)=>sum+(d.amount-d.paid),0)
  const collected = payments.reduce((sum,p)=>sum+p.amount,0)
  const overdue = debts.filter(d=>d.amount>d.paid && d.due < today()).reduce((sum,d)=>sum+d.amount-d.paid,0)

  const navItems: {name:View;icon:any}[] = [
    {name:'Dashboard',icon:LayoutDashboard},{name:'Customers',icon:Users},{name:'Debts',icon:ReceiptText},
    {name:'Payments',icon:CreditCard},{name:'Reminders',icon:MessageCircle},{name:'Reports',icon:BarChart3},
    {name:'Subscription',icon:Crown},{name:'Settings',icon:Settings},
  ]

  const openReminder = (customer:Customer,debt?:Debt) => {
    const balance = debt ? debt.amount-debt.paid : debts.filter(d=>d.customerId===customer.id).reduce((s,d)=>s+d.amount-d.paid,0)
    const due = debt?.due || 'soon'
    const template = business?.default_reminder_message || 'Hello {customer_name},\n\nThis is a friendly payment reminder from {business_name}.\nYour outstanding balance is {balance}.\nYour payment was due on {due_date}.\nPlease make your payment at your earliest convenience.\nThank you for your continued support!'
    const message = template.replaceAll('{customer_name}',customer.name.split(' ')[0]).replaceAll('{business_name}',business?.name||'').replaceAll('{balance}',money(balance)).replaceAll('{due_date}',due)
    window.open(`https://wa.me/${customer.phone.replace(/\D/g,'').replace(/^0/,'254')}?text=${encodeURIComponent(message)}`,'_blank')
  }

  const createBusiness = async (e:FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const client = supabase
    if (!client || !session) return
    const form = new FormData(e.currentTarget)
    const {data,error:createError} = await client.from('businesses').insert({owner_id:session.user.id,name:String(form.get('name')).trim(),currency:'KES'}).select('*').single()
    if (createError) { setError(createError.message); return }
    setBusiness(data)
  }
  const addCustomer = async (e:FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const client = supabase
    if (!client || !business) return
    const form = new FormData(e.currentTarget)
    const {data,error:addError} = await client.from('customers').insert({business_id:business.id,full_name:String(form.get('name')).trim(),phone:String(form.get('phone')).trim(),email:String(form.get('email')||'').trim()||null,notes:String(form.get('notes')||'').trim()||null}).select('*').single()
    if (addError) { notify(`Could not add customer: ${addError.message}`); return }
    setCustomers(current=>[{id:data.id,name:data.full_name,phone:data.phone,email:data.email||'',notes:data.notes||'',added:data.created_at.slice(0,10)},...current])
    setModal(null); notify('Customer added successfully')
  }
  const addDebt = async (e:FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const client = supabase
    if (!client || !business) return
    const form = new FormData(e.currentTarget)
    const {data,error:addError} = await client.from('debts').insert({business_id:business.id,customer_id:Number(form.get('customer')),description:String(form.get('description')).trim(),original_amount:Number(form.get('amount')),due_date:String(form.get('due')),notes:String(form.get('notes')||'').trim()||null}).select('*').single()
    if (addError) { notify(`Could not record debt: ${addError.message}`); return }
    setDebts(current=>[{id:data.id,customerId:data.customer_id,description:data.description,amount:data.original_amount,paid:data.amount_paid,due:data.due_date,created:data.created_at.slice(0,10),notes:data.notes||''},...current])
    setModal(null); notify('Debt recorded successfully')
  }
  const addPayment = async (e:FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const client = supabase
    if (!client) return
    const form = new FormData(e.currentTarget)
    const amount = Number(form.get('amount'))
    const {error:paymentError} = await client.rpc('record_payment',{p_debt_id:Number(form.get('debt')),p_amount:amount,p_method:String(form.get('method')),p_date:String(form.get('date')),p_notes:String(form.get('notes')||'').trim()||null})
    if (paymentError) { notify(`Could not record payment: ${paymentError.message}`); return }
    const [{data:debtRows,error:debtError},{data:paymentRows,error:paymentsError}] = await Promise.all([
      client.from('debts').select('*').eq('business_id',business?.id),
      client.from('payments').select('*').eq('business_id',business?.id).order('payment_date',{ascending:false}),
    ])
    if (debtError || paymentsError) { notify(`Payment recorded, but refresh failed: ${(debtError || paymentsError)?.message}`); return }
    setDebts((debtRows||[]).map(row=>({id:row.id,customerId:row.customer_id,description:row.description,amount:row.original_amount,paid:row.amount_paid,due:row.due_date,created:row.created_at.slice(0,10),notes:row.notes||''})))
    setPayments((paymentRows||[]).map(row=>({id:row.id,customerId:row.customer_id,debtId:row.debt_id,amount:row.amount,method:row.method,date:row.payment_date,notes:row.notes||''})))
    setModal(null); notify('Payment recorded successfully')
  }

  const filteredCustomers=customers.filter(c=>`${c.name} ${c.phone}`.toLowerCase().includes(search.toLowerCase()))

  if (!supabaseConfigured || !supabase) return <SetupRequired/>
  if (authLoading) return <div className="auth-page"><p>Connecting to Supabase…</p></div>
  if (!session) return <AuthPage error={error} onError={setError}/>
  if (workspaceLoading) return <div className="auth-page"><p>Loading your business data…</p></div>
  if (!business) return <BusinessSetup error={error} onSubmit={createBusiness}/>
  const client = supabase

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav?'open':''}`}>
        <div className="brand"><div className="brand-mark"><ReceiptText size={20}/></div><span>DeniTracker</span></div>
        <nav>
          {navItems.map(item=>{const Icon=item.icon; return <button key={item.name} className={view===item.name?'active':''} onClick={()=>{setView(item.name);setMobileNav(false)}}><Icon size={19}/><span>{item.name}</span></button>})}
        </nav>
        <button className="logout" onClick={async()=>{const {error:signOutError}=await client.auth.signOut();if(signOutError)notify(`Could not sign out: ${signOutError.message}`)}}><LogOut size={19}/><span>Logout</span></button>
      </aside>
      {mobileNav && <div className="nav-backdrop" onClick={()=>setMobileNav(false)}/>}

      <main>
        <header className="topbar">
          <button className="mobile-menu" onClick={()=>setMobileNav(true)} aria-label="Open menu"><Menu size={22}/></button>
          <div className="topbar-title"><h1>{view}</h1></div>
          <div className="top-actions">
            <button className="icon-btn"><Bell size={19}/><i/></button>
            <div className="profile"><div className="avatar">{initials(business.name)}</div><div><strong>{business.name}</strong><span>{session.user.email}</span></div><ChevronDown size={16}/></div>
          </div>
        </header>

        <div className="content">
          {error && <div role="alert" className="error-banner">{error}</div>}
          {view==='Dashboard' && <Dashboard currentDate={currentDate} name={session.user.user_metadata.full_name || session.user.email?.split('@')[0] || 'there'} outstanding={outstanding} collected={collected} overdue={overdue} customers={customers} debts={debts} payments={payments} setModal={setModal} openReminder={openReminder}/>}
          {view==='Customers' && <Customers customers={filteredCustomers} search={search} setSearch={setSearch} debts={debts} setModal={setModal} openReminder={openReminder}/>}
          {view==='Debts' && <Debts debts={debts} customers={customers} setModal={setModal} openReminder={openReminder}/>}
          {view==='Payments' && <Payments payments={payments} customers={customers} debts={debts} setModal={setModal}/>}
          {view==='Reminders' && <Reminders customers={customers} debts={debts} openReminder={openReminder}/>}
          {view==='Reports' && <Reports outstanding={outstanding} collected={collected} overdue={overdue} debts={debts} customers={customers} payments={payments}/>}
          {view==='Subscription' && <Subscription/>}
          {view==='Settings' && <SettingsPage business={business} onSave={async (values:Partial<Business>)=>{
            const {data,error:updateError}=await client.from('businesses').update(values).eq('id',business.id).select('*').single()
            if (updateError) { notify(`Could not save settings: ${updateError.message}`); return }
            setBusiness(data); notify('Business settings saved')
          }}/>}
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
          <label>Payment date<input name="date" type="date" defaultValue={today()} required/></label>
          <label>Notes <span>(optional)</span><textarea name="notes"/></label>
          <div className="form-actions"><button type="button" className="btn-secondary" onClick={()=>setModal(null)}>Cancel</button><button className="btn-primary">Record payment</button></div>
        </form>}
      </Modal>}
      {toast && <div className="toast"><Check size={18}/>{toast}</div>}
    </div>
  )
}

function SetupRequired() {
  return <div className="auth-page"><section className="auth-card"><div className="brand"><div className="brand-mark"><ReceiptText size={20}/></div><span>DeniTracker</span></div><h1>Connect Supabase to continue</h1><p>Set the public project URL and anon key in your environment, then restart the app.</p><code>VITE_SUPABASE_URL<br/>VITE_SUPABASE_ANON_KEY</code></section></div>
}

function AuthPage({error,onError}:{error:string;onError:(message:string)=>void}) {
  const [mode,setMode] = useState<'signin'|'signup'>('signin')
  const [busy,setBusy] = useState(false)
  const [notice,setNotice] = useState('')

  const submit = async (event:FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) return
    setBusy(true); onError(''); setNotice('')
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email')).trim()
    const password = String(form.get('password'))
    const result = mode==='signin'
      ? await supabase.auth.signInWithPassword({email,password})
      : await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: new URL(import.meta.env.BASE_URL,window.location.origin).toString() },
      })
    setBusy(false)
    if (result.error) { onError(result.error.message); return }
    if (mode==='signup' && !result.data.session) setNotice('Check your email to confirm your account, then sign in.')
  }

  return <div className="auth-page"><section className="auth-card"><div className="brand"><div className="brand-mark"><ReceiptText size={20}/></div><span>DeniTracker</span></div><h1>{mode==='signin'?'Sign in to your account':'Create your account'}</h1><p>Securely manage your customers, debts and payments.</p>
    <form className="form-grid auth-form" onSubmit={submit}><label>Email address<input name="email" type="email" required autoComplete="email" placeholder="you@example.com"/></label><label>Password<input name="password" type="password" required minLength={6} autoComplete={mode==='signin'?'current-password':'new-password'} placeholder="At least 6 characters"/></label><button className="btn-primary" disabled={busy}>{busy?'Please wait…':mode==='signin'?'Sign in':'Create account'}</button></form>
    {error&&<p className="auth-error" role="alert">{error}</p>}{notice&&<p className="auth-notice" role="status">{notice}</p>}
    <button className="auth-switch" onClick={()=>{setMode(mode==='signin'?'signup':'signin');onError('');setNotice('')}}>{mode==='signin'?'New to DeniTracker? Create an account':'Already registered? Sign in'}</button>
  </section></div>
}

function BusinessSetup({error,onSubmit}:{error:string;onSubmit:(event:FormEvent<HTMLFormElement>)=>void}) {
  return <div className="auth-page"><section className="auth-card"><div className="brand"><div className="brand-mark"><ReceiptText size={20}/></div><span>DeniTracker</span></div><h1>Set up your business</h1><p>Your account is ready. Add your business name to create its private workspace.</p><form className="form-grid auth-form" onSubmit={onSubmit}><label>Business name<input name="name" required autoFocus placeholder="e.g. Kijani Supplies"/></label><button className="btn-primary">Create workspace</button></form>{error&&<p className="auth-error" role="alert">{error}</p>}</section></div>
}

function Modal({title,onClose,children}:{title:string;onClose:()=>void;children:any}) {
  return <div className="modal-backdrop"><div className="modal"><div className="modal-head"><h2>{title}</h2><button onClick={onClose} aria-label="Close"><X size={20}/></button></div>{children}</div></div>
}

function Dashboard({currentDate,name,outstanding,collected,overdue,customers,debts,payments,setModal,openReminder}:any) {
  const recent=[...payments].reverse().slice(0,4)
  const overdueDebts=debts.filter((d:Debt)=>d.amount>d.paid && d.due<today())
  const chartData=Array.from({length:7},(_,index)=>{
    const date=new Date()
    date.setDate(date.getDate()-(6-index))
    const day=dateKey(date)
    return {day:date.toLocaleDateString('en',{day:'numeric',month:'short'}),amount:payments.filter((payment:Payment)=>payment.date===day).reduce((total:number,payment:Payment)=>total+payment.amount,0)}
  })
  return <>
    <div className="page-heading"><div><p>{currentDate.toLocaleDateString('en',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p><h2>Welcome, {name}</h2></div><div className="heading-actions"><button className="btn-secondary" onClick={()=>setModal('customer')}><Users size={17}/>Add customer</button><button className="btn-primary" onClick={()=>setModal('payment')}><Plus size={18}/>Record payment</button></div></div>
    <div className="stat-grid">
      <Stat label="Total debt" value={money(outstanding)} icon={WalletCards} tone="navy" change="+12.5%"/>
      <Stat label="Total collected" value={money(collected)} icon={TrendingUp} tone="green" change="+8.2%"/>
      <Stat label="Overdue debt" value={money(overdue)} icon={AlertCircle} tone="red" change="This month"/>
      <Stat label="Total customers" value={String(customers.length)} icon={Users} tone="purple" change="+2 this month"/>
    </div>
    <div className="dashboard-grid">
      <section className="card chart-card"><div className="card-head"><div><h3>Collections overview</h3><p>Payments collected in the last 7 days</p></div><button className="period-btn">Last 7 days <ChevronDown size={14}/></button></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{top:10,right:8,left:-18,bottom:0}}><defs><linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#1e9b6a" stopOpacity={0.18}/><stop offset="95%" stopColor="#1e9b6a" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f2"/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fontSize:11,fill:'#8b96a4'}}/><YAxis axisLine={false} tickLine={false} tick={{fontSize:11,fill:'#8b96a4'}}/><Tooltip formatter={(v:any)=>money(Number(v))}/><Area type="monotone" dataKey="amount" stroke="#178a5b" strokeWidth={3} fill="url(#colorAmount)"/></AreaChart></ResponsiveContainer></div></section>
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
  return <><div className="page-heading"><div><p>Track money owed to your business</p><h2>Debts</h2></div><button className="btn-primary" onClick={()=>setModal('debt')}><Plus size={18}/>Record debt</button></div><section className="card list-card"><div className="table-tools"><div className="search-box"><Search size={17}/><input placeholder="Search debts"/></div><button className="btn-secondary">All statuses <ChevronDown size={14}/></button></div><div className="debt-table"><div className="table-head"><span>Customer</span><span>Description</span><span>Due date</span><span>Balance</span><span>Status</span><span/></div>{debts.map((d:Debt)=>{const c=customers.find((x:Customer)=>x.id===d.customerId);const balance=d.amount-d.paid;const status=balance===0?'Paid':d.due<today()?'Overdue':d.paid?'Partial':'Unpaid';return <div className="debt-row" key={d.id}><div className="person"><div className="customer-avatar">{initials(c?.name||'?')}</div><strong>{c?.name}</strong></div><span>{d.description}</span><span>{d.due}</span><strong>{money(balance)}</strong><span className={`status ${status.toLowerCase().replace(' ','')}`}>{status}</span><button className="remind-btn" onClick={()=>openReminder(c,d)}><MessageCircle size={16}/></button></div>})}</div></section></>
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

function SettingsPage({business,onSave}:{business:Business;onSave:(values:Partial<Business>)=>Promise<void>}){
  const submit = (event:FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    void onSave({name:String(form.get('name')).trim(),phone:String(form.get('phone')).trim()||null,email:String(form.get('email')).trim()||null,location:String(form.get('location')).trim()||null,mpesa_till_or_paybill:String(form.get('mpesa')).trim()||null,payment_instructions:String(form.get('instructions')).trim()||null,default_reminder_message:String(form.get('reminder')).trim()||null})
  }
  return <><div className="page-heading"><div><p>Manage your business information</p><h2>Business settings</h2></div></div><form onSubmit={submit}><div className="settings-grid"><section className="card settings-card"><h3>Business profile</h3><div className="form-grid"><label>Business name<input name="name" defaultValue={business.name} required/></label><label>Business phone<input name="phone" defaultValue={business.phone||''}/></label><label>Business email<input name="email" type="email" defaultValue={business.email||''}/></label><label>Location<input name="location" defaultValue={business.location||''}/></label></div></section><section className="card settings-card"><h3>Payment details</h3><div className="form-grid"><label>M-Pesa Till / Paybill<input name="mpesa" defaultValue={business.mpesa_till_or_paybill||''} placeholder="Enter Till or Paybill number"/></label><label>Payment instructions<textarea name="instructions" defaultValue={business.payment_instructions||''} placeholder="Add payment instructions"/></label><label>Default reminder message<textarea name="reminder" defaultValue={business.default_reminder_message||''} placeholder="Hello {customer_name}, your balance is {balance}."/></label></div></section></div><div className="settings-save"><button className="btn-primary">Save changes</button></div></form></>
}

export default App
