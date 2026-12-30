<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useAuthStore } from '@/stores/auth';
import { useTenantStore } from '@/stores/tenant';
import { useLocaleStore } from '@/stores/locale';
import { listTasks, type TaskRecord, type TaskStatus } from '@/features/tasks/api';
import PageHeader from '@/components/patterns/PageHeader';
import Card from '@/components/patterns/Card';
const auth=useAuthStore(), tenant=useTenantStore(), locale=useLocaleStore();
const en=computed(()=>locale.locale==='en');
const labels=computed(()=>en.value?{
 title:'Task operations',description:'Tenant-scoped operational view of task workload and deadlines.',
 total:'Visible tasks',todo:'To do',progress:'In progress',blocked:'Blocked',completed:'Completed',due:'Due date',
 assignee:'Assignee',creator:'Creator',status:'Status',loading:'Loading task operations…',empty:'No tasks are visible in this tenant.',
 unavailable:'Task operations are temporarily unavailable. Retry the request.',forbidden:'Your account does not have permission to view task operations.',
 noTenant:'No active tenant context is available. Select an accessible tenant.',retry:'Retry',details:'Task details',
 personal:'Personal',corporate:'Corporate',noDue:'No due date',workspace:'Open task workspace'
}:{title:'የተግባር ኦፕሬሽኖች',description:'በንቁ ቴናንት ውስጥ ያሉ ተግባሮችን እና ቀነ ገደቦችን ይከታተሉ።',
 total:'የሚታዩ ተግባሮች',todo:'ያልተጀመሩ',progress:'በሂደት ላይ',blocked:'የታገዱ',completed:'የተጠናቀቁ',due:'ቀነ ገደብ',
 assignee:'ተመዳቢ',creator:'ፈጣሪ',status:'ሁኔታ',loading:'የተግባር መረጃ በመጫን ላይ…',empty:'በዚህ ቴናንት ውስጥ የሚታይ ተግባር የለም።',
 unavailable:'የተግባር መረጃ አሁን አይገኝም።',forbidden:'ይህን መረጃ ለማየት ፈቃድ የለዎትም።',
 noTenant:'ንቁ ቴናንት አልተመረጠም።',retry:'እንደገና ይሞክሩ',details:'የተግባር ዝርዝር',
 personal:'የግል',corporate:'የድርጅት',noDue:'ቀነ ገደብ የለም',workspace:'ወደ ተግባር ወርክስፔስ ይሂዱ'});
const statuses:readonly TaskStatus[]=['todo','in_progress','blocked','completed','cancelled'];
const tenantId=computed(()=>tenant.effectiveTenantId);
const rows=ref<readonly TaskRecord[]>([]);
const totals=ref<Record<TaskStatus,number>>({todo:0,in_progress:0,blocked:0,completed:0,cancelled:0});
const loading=ref(false),unavailable=ref(false),forbidden=ref(false);
const selected=ref<TaskRecord|null>(null);
let requestVersion=0;
const cards=computed(()=>[
 {key:'total',label:labels.value.total,value:Object.values(totals.value).reduce((a,b)=>a+b,0)},
 {key:'todo',label:labels.value.todo,value:totals.value.todo},
 {key:'progress',label:labels.value.progress,value:totals.value.in_progress},
 {key:'blocked',label:labels.value.blocked,value:totals.value.blocked},
 {key:'completed',label:labels.value.completed,value:totals.value.completed},
]);
function resetState(){rows.value=[];selected.value=null;totals.value={todo:0,in_progress:0,blocked:0,completed:0,cancelled:0};}
function statusCode(error:unknown){const e=error as {status?:number;statusCode?:number;response?:{status?:number}};return e?.status??e?.statusCode??e?.response?.status;}
async function load(){
 const version=++requestVersion,scope=tenantId.value;resetState();unavailable.value=false;forbidden.value=false;
 if(!scope){loading.value=false;unavailable.value=true;return;}
 if(!auth.permissions.includes('task.view')){loading.value=false;forbidden.value=true;return;}
 loading.value=true;
 try{
  const [page,...counts]=await Promise.all([listTasks({page:1}),...statuses.map(status=>listTasks({status,page:1}))]);
  if(version!==requestVersion||scope!==tenantId.value)return;
  rows.value=page.data;statuses.forEach((status,index)=>{totals.value[status]=counts[index].total;});selected.value=page.data[0]??null;
 }catch(error){
  if(version!==requestVersion||scope!==tenantId.value)return;
  forbidden.value=statusCode(error)===403;unavailable.value=!forbidden.value;
 }finally{if(version===requestVersion&&scope===tenantId.value)loading.value=false;}
}
watch(tenantId,()=>{requestVersion++;resetState();void load();});
watch(()=>auth.permissions.includes('task.view'),()=>{requestVersion++;resetState();void load();});
onMounted(load);onUnmounted(()=>{requestVersion++;});
</script>
<template>
 <main class="admin-task-operations" data-testid="admin-task-operations">
  <PageHeader :title="labels.title" :description="labels.description"/>
  <p v-if="!tenantId" class="state" role="alert">{{labels.noTenant}}</p>
  <p v-else-if="forbidden" class="state" role="alert">{{labels.forbidden}}</p>
  <p v-else-if="unavailable" class="state" role="alert">{{labels.unavailable}} <button type="button" @click="load">{{labels.retry}}</button></p>
  <p v-else-if="loading" class="state" role="status">{{labels.loading}}</p>
  <template v-else>
   <section class="metrics" aria-label="Task metrics"><Card v-for="card in cards" :key="card.key"><p>{{card.label}}</p><strong>{{card.value}}</strong></Card></section>
   <section class="operations-grid">
    <Card><h2>{{labels.details}}</h2><p v-if="!rows.length">{{labels.empty}}</p>
     <button v-for="task in rows" :key="task.id" class="task-row" type="button" :aria-pressed="selected?.id===task.id" @click="selected=task">
      <strong>{{task.title}}</strong><span>{{task.task_scope==='corporate'?labels.corporate:labels.personal}} · {{task.status}}</span><small>{{task.due_on_ec?.formatted_am??labels.noDue}}</small>
     </button>
    </Card>
    <Card v-if="selected"><h2>{{selected.title}}</h2><p>{{selected.description||'—'}}</p>
     <dl><div><dt>{{labels.status}}</dt><dd>{{selected.status}}</dd></div><div><dt>{{labels.due}}</dt><dd>{{selected.due_on_ec?.formatted_am??labels.noDue}}</dd></div>
      <div><dt>{{labels.assignee}}</dt><dd>#{{selected.assigned_to_user_id??'—'}}</dd></div><div><dt>{{labels.creator}}</dt><dd>#{{selected.created_by}}</dd></div><div><dt>Progress</dt><dd>{{selected.progress_percent}}%</dd></div></dl>
     <RouterLink to="/tasks">{{labels.workspace}}</RouterLink>
    </Card>
   </section>
  </template>
 </main>
</template>
<style scoped>
.admin-task-operations{display:flex;flex-direction:column;gap:var(--arna-space-4);min-width:0}
.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:var(--arna-space-3)}
.metrics p{color:var(--arna-color-text-secondary);margin:0 0 var(--arna-space-2)}.metrics strong{font-size:var(--arna-font-size-heading-2);font-variant-numeric:tabular-nums}
.operations-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:var(--arna-space-3)}
.task-row{display:flex;flex-direction:column;align-items:flex-start;width:100%;gap:var(--arna-space-1);padding:var(--arna-space-3);margin-block:var(--arna-space-1);border:1px solid var(--arna-color-border-default);border-radius:var(--arna-radius-md);background:var(--arna-color-surface-raised);color:var(--arna-color-text-primary);text-align:start;cursor:pointer}
.task-row[aria-pressed=true]{border-color:var(--arna-color-action-primary);background:var(--arna-color-state-selected)}.task-row span,.task-row small,.state{color:var(--arna-color-text-secondary)}
.state{padding:var(--arna-space-4);border:1px solid var(--arna-color-border-default);border-radius:var(--arna-radius-md)}dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:var(--arna-space-3)}dt{color:var(--arna-color-text-secondary);font-size:var(--arna-font-size-caption)}dd{margin:0;overflow-wrap:anywhere}
@media(max-width:720px){.operations-grid{grid-template-columns:minmax(0,1fr)}}
</style>
