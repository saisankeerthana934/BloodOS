const BASE_URL =
"http://localhost:5000/api";

export const getDashboard = () =>
fetch(`${BASE_URL}/dashboard`)
.then(res=>res.json());

export const getRequests = () =>
fetch(`${BASE_URL}/requests`)
.then(res=>res.json());

export const getTopDonors = () =>
fetch(`${BASE_URL}/donors/top`)
.then(res=>res.json());

export const startWorkflow = (
data
)=>
fetch(
`${BASE_URL}/workflow/start`,
{
method:"POST",
headers:{
"Content-Type":
"application/json"
},
body:JSON.stringify(data)
}
).then(res=>res.json());