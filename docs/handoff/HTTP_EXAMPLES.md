# HTTP EXAMPLES (generated)

Captured from the mock by `pnpm handoff:examples`. The PHP API must answer identically (arrays trimmed to 2 items). All requests send `Authorization: Bearer <accessToken>` except login/captcha/refresh.

## Current user

```http
GET /api/v1/auth/me
# as counsellor1
```

**200**

```json
{
  "data": {
    "user": {
      "id": "2",
      "role": "COUNSELLOR",
      "name": "Meera Patil",
      "staffId": "1"
    },
    "profile": {
      "fullName": "Meera Patil",
      "contactNo": "6201290182",
      "address": "Pune Talegaon MMU base",
      "degree": null,
      "registrationNo": null,
      "profileImageUrl": null
    },
    "partner": {
      "name": "Medihelp Foundation",
      "shortName": "Medihelp",
      "legalName": "Jubilant Bhartia Foundation",
      "logoUrl": "/brand/partner-logo.svg",
      "techPartnerName": "Technology Partner",
      "primaryColor": "#0B4F9E"
    },
    "sponsors": [
      {
        "name": "New Holland Agriculture",
        "logoUrl": "/brand/sponsor-logo.svg",
        "tagline": "जान भी, शान भी!"
      }
    ],
    "scope": {
      "districtIds": [
        "1"
      ],
      "blockIds": [
        "1"
      ],
      "villageIds": [
        "1",
        "2"
      ]
    }
  }
}
```

## Home summary (counsellor)

```http
GET /api/v1/home/summary
# as counsellor1
```

**200**

```json
{
  "data": {
    "role": "COUNSELLOR",
    "appointments": 174,
    "doctorToAddress": 172,
    "medicineToBeDelivered": 103,
    "attendance": "PENDING"
  }
}
```

## Patients (paged)

```http
GET /api/v1/patients?page=1&pageSize=2
# as admin
```

**200**

```json
{
  "data": [
    {
      "id": "1618581",
      "displayId": "1618581 (Medihelp)",
      "uniqueCode": null,
      "name": "Chhaya Deshmukh",
      "ageYears": 56,
      "gender": "FEMALE",
      "contactNo": "6297355820",
      "villageName": "Shivganj",
      "blockName": "Chandrapur",
      "districtName": "Gauwahati(BB)",
      "stateName": "Assam",
      "latestAppointmentDate": "2026-11-27",
      "symptoms": [
        "Cough",
        "Skin Patches"
      ],
      "diseases": [],
      "medicines": [],
      "addedBy": "Nanda Shah",
      "createdAt": "2026-11-21T08:56:00.000Z"
    },
    {
      "id": "1618577",
      "displayId": "1618577 (Medihelp)",
      "uniqueCode": null,
      "name": "Mukesh Shinde",
      "ageYears": 52,
      "gender": "MALE",
      "contactNo": "7432057599",
      "villageName": "Shivganj",
      "blockName": "Chandrapur",
      "districtName": "Gauwahati(BB)",
      "stateName": "Assam",
      "latestAppointmentDate": "2026-11-27",
      "symptoms": [
        "Dizziness"
      ],
      "diseases": [],
      "medicines": [],
      "addedBy": "Nanda Shah",
      "createdAt": "2026-11-25T05:25:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 2,
    "total": 595,
    "totalPages": 298
  }
}
```

## Patient lookup by contact

```http
GET /api/v1/patients/lookup?q=a
# as counsellor1
```

**200**

```json
{
  "data": [
    {
      "id": "1618028",
      "name": "Vinod Naidu",
      "gender": "MALE",
      "ageYears": 52,
      "ageMonths": 10,
      "dob": null,
      "contactNo": "7353886336",
      "uniqueCode": "PUS-0011-1",
      "villageId": "1",
      "villageName": "Pusane",
      "blockId": "1"
    },
    {
      "id": "1618029",
      "name": "Murugan Naidu",
      "gender": "MALE",
      "ageYears": 52,
      "ageMonths": 11,
      "dob": null,
      "contactNo": "7353886336",
      "uniqueCode": "PUS-0011-2",
      "villageId": "1",
      "villageName": "Pusane",
      "blockId": "1"
    }
  ]
}
```

## Register a family

```http
POST /api/v1/families
# as counsellor1
Content-Type: application/json

{
  "headName": "Ramesh Patil",
  "gender": "MALE",
  "ageYears": 42,
  "employment": "FARMER",
  "income": "BELOW_5K",
  "contactNo": "9876543210",
  "codePart1": "PUS",
  "codePart2": "9001",
  "memberNo": 1,
  "totalMembers": 4,
  "stateId": "10",
  "districtId": "1",
  "blockId": "1",
  "villageId": "1"
}
```

**200**

```json
{
  "data": {
    "family": {
      "id": "36",
      "headName": "Ramesh Patil",
      "codeRoot": "PUS-9001",
      "uniqueCode": "PUS-9001-1",
      "contactNo": "9876543210",
      "totalMembers": 4,
      "villageName": "Pusane",
      "blockName": "Talegaon",
      "createdAt": "2026-11-27T05:08:14.656Z"
    },
    "patientId": "1618596"
  }
}
```

## Validation error (422)

```http
POST /api/v1/families
# as counsellor1
Content-Type: application/json

{
  "headName": "",
  "contactNo": "123"
}
```

**422**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Some fields are invalid",
    "details": [
      {
        "field": "headName",
        "message": "Head of household is required"
      },
      {
        "field": "gender",
        "message": "Invalid option: expected one of \"MALE\"|\"FEMALE\"|\"OTHER\""
      }
    ],
    "requestId": "d6566b69"
  }
}
```

## Appointment status counts

```http
GET /api/v1/appointments/status-summary
# as counsellor1
```

**200**

```json
{
  "data": {
    "assigned": 172,
    "notAssigned": 2
  }
}
```

## Doctor options

```http
GET /api/v1/staff/doctors/options
# as counsellor1
```

**200**

```json
{
  "data": [
    {
      "id": "3",
      "name": "Dr. Rohan Joshi",
      "registrationNo": "4545"
    }
  ]
}
```

## Case summary (doctor)

```http
GET /api/v1/cases/summary
# as doctor1
```

**200**

```json
{
  "data": {
    "role": "DOCTOR",
    "pending": 51,
    "attended": 121
  }
}
```

## Pending cases by district

```http
GET /api/v1/cases/pending-by-district
# as doctor1
```

**200**

```json
{
  "data": [
    {
      "districtId": "1",
      "districtName": "Pune Talegaon",
      "count": 51
    }
  ]
}
```

## Dispensing summary

```http
GET /api/v1/dispensing/summary
# as pharmacist1
```

**200**

```json
{
  "data": {
    "delivered": 18,
    "pending": 129
  }
}
```

## Medicine requests with tab counts

```http
GET /api/v1/medicine-requests?pageSize=2
# as admin
```

**200**

```json
{
  "data": [
    {
      "id": "11",
      "code": "PUN1011",
      "requestedByName": "Pooja Shinde",
      "stateName": "Maharashtra",
      "districtName": "Pune Talegaon",
      "requestedAt": "2026-11-17T05:15:00.000Z",
      "status": "DELIVERED",
      "itemCount": 3
    },
    {
      "id": "10",
      "code": "PUN1010",
      "requestedByName": "Pooja Shinde",
      "stateName": "Maharashtra",
      "districtName": "Pune Talegaon",
      "requestedAt": "2026-11-15T05:21:00.000Z",
      "status": "DELIVERED",
      "itemCount": 2
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 2,
    "total": 11,
    "totalPages": 6,
    "counts": {
      "requested": 6,
      "dispatched": 3,
      "delivered": 2
    }
  }
}
```

## Forbidden (403)

```http
GET /api/v1/dashboard/summary
# as counsellor1
```

**403**

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "You do not have access to this resource",
    "requestId": "9b37fc39"
  }
}
```

## Dashboard summary

```http
GET /api/v1/dashboard/summary
# as admin
```

**200**

```json
{
  "data": {
    "states": 18,
    "districts": 27,
    "mmu": 12,
    "doctors": 12,
    "appointments": 905,
    "campActivities": 16,
    "pregnantWomen": 40,
    "snapshot": {
      "locations": 42,
      "doctors": 12,
      "patients": 75,
      "lastUpdated": "2026-11-27T05:08:14.923Z"
    }
  }
}
```

## Dashboard chart (gender)

```http
GET /api/v1/dashboard/charts/gender
# as admin
```

**200**

```json
{
  "data": {
    "total": 464,
    "labels": [
      "Male",
      "Female"
    ],
    "series": [
      {
        "name": "Patients",
        "data": [
          227,
          229
        ]
      }
    ]
  }
}
```

## Master options (villages in scope)

```http
GET /api/v1/master/options/villages
# as counsellor1
```

**200**

```json
{
  "data": [
    {
      "id": "4",
      "name": "Ambi"
    },
    {
      "id": "2",
      "name": "Induri"
    }
  ]
}
```
