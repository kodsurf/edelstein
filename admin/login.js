document.querySelector('form').onsubmit=async e=>{
  e.preventDefault()
  const form=e.currentTarget,btn=form.querySelector('button')
  btn.disabled=true
  try{
    const response=await fetch('/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))})
    if(!response.ok)throw Error((await response.json()).error)
    location.replace('/admin')
  }catch(e){form.querySelector('p').textContent=e.message;btn.disabled=false}
}
