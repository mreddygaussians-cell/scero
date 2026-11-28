#!/usr/bin/env python3
"""
Scero Compliance OS - v3.0 Backend Test Suite
Tests Gemini AI Copilot, Business Resilience, Trust Center, and Regression
"""
import requests
import json
import sys
import time
import uuid

BASE_URL = "https://scero-compliance-os.preview.emergentagent.com/api"

# Test counters
total_tests = 0
passed_tests = 0
failed_tests = 0

# Track created resources for cleanup
created_bia_ids = []
created_plan_ids = []
created_exercise_ids = []
created_doc_ids = []

def test(name):
    """Decorator to track test execution"""
    def decorator(func):
        def wrapper(*args, **kwargs):
            global total_tests, passed_tests, failed_tests
            total_tests += 1
            try:
                print(f"\n{'='*80}")
                print(f"TEST {total_tests}: {name}")
                print(f"{'='*80}")
                result = func(*args, **kwargs)
                passed_tests += 1
                print(f"✅ PASSED: {name}")
                return result
            except AssertionError as e:
                failed_tests += 1
                print(f"❌ FAILED: {name}")
                print(f"   Error: {str(e)}")
                return None
            except Exception as e:
                failed_tests += 1
                print(f"❌ FAILED: {name}")
                print(f"   Exception: {str(e)}")
                return None
        return wrapper
    return decorator

def login(email, password, mfa="123456"):
    """Helper to login and get token"""
    payload = {"email": email, "password": password, "mfaToken": mfa}
    resp = requests.post(f"{BASE_URL}/auth/login", json=payload, timeout=30)
    print(f"Login {email}: {resp.status_code}")
    if resp.status_code == 200:
        data = resp.json()
        print(f"  User: {data.get('user', {}).get('name')} | Role: {data.get('user', {}).get('role')}")
        return data["token"]
    else:
        print(f"  Error: {resp.text}")
        return None

# ============================================================================
# PHASE 1: AUTHENTICATION
# ============================================================================
@test("Login admin@scero.com -> 200, returns token")
def test_admin_login():
    token = login("admin@scero.com", "scero", "123456")
    assert token is not None, "Admin login failed"
    print(f"  ✓ Admin login successful")
    return token

@test("Login auditor@scero.com -> 200, returns token")
def test_auditor_login():
    token = login("auditor@scero.com", "scero", "123456")
    assert token is not None, "Auditor login failed"
    print(f"  ✓ Auditor login successful")
    return token

# ============================================================================
# PHASE 2: GEMINI AI COPILOT
# ============================================================================
@test("GET /api/ai/status -> 200, returns provider and model")
def test_ai_status(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    resp = requests.get(f"{BASE_URL}/ai/status", headers=headers, timeout=30)
    print(f"AI status: {resp.status_code}")
    print(f"Response: {resp.text}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert "provider" in data, "No provider in response"
    assert "model" in data, "No model in response"
    assert "configured" in data, "No configured in response"
    assert data["provider"] == "gemini", f"Wrong provider: {data['provider']}"
    print(f"  ✓ AI configured: provider={data['provider']}, model={data['model']}, configured={data['configured']}")
    return data

@test("POST /api/ai/chat with empty message -> 400")
def test_ai_chat_empty_message(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    payload = {"sessionId": str(uuid.uuid4()), "message": ""}
    resp = requests.post(f"{BASE_URL}/ai/chat", json=payload, headers=headers, timeout=30)
    print(f"AI chat with empty message: {resp.status_code}")
    print(f"Response: {resp.text}")
    assert resp.status_code == 400, f"Expected 400, got {resp.status_code}"
    print(f"  ✓ Empty message correctly rejected with 400")

@test("POST /api/ai/chat multi-turn conversation (tell name, then ask) -> 200")
def test_ai_chat_multiturn(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    session_id = f"TEST_SESSION_{uuid.uuid4()}"
    
    # First message: tell AI a name
    print("  First turn: telling AI a name...")
    payload1 = {"sessionId": session_id, "message": "My name is Alex Chen and I work in compliance."}
    resp1 = requests.post(f"{BASE_URL}/ai/chat", json=payload1, headers=headers, timeout=120)
    print(f"  First chat: {resp1.status_code}")
    assert resp1.status_code == 200, f"Expected 200, got {resp1.status_code}: {resp1.text}"
    
    data1 = resp1.json()
    assert "sessionId" in data1, "No sessionId in response"
    assert "reply" in data1, "No reply in response"
    assert data1["sessionId"] == session_id, f"Wrong sessionId: {data1['sessionId']}"
    print(f"  First reply: {data1['reply'][:100]}...")
    
    # Wait a moment
    time.sleep(2)
    
    # Second message: ask AI to recall the name
    print("  Second turn: asking AI to recall the name...")
    payload2 = {"sessionId": session_id, "message": "What is my name?"}
    resp2 = requests.post(f"{BASE_URL}/ai/chat", json=payload2, headers=headers, timeout=120)
    print(f"  Second chat: {resp2.status_code}")
    assert resp2.status_code == 200, f"Expected 200, got {resp2.status_code}: {resp2.text}"
    
    data2 = resp2.json()
    assert "reply" in data2, "No reply in second response"
    reply_lower = data2["reply"].lower()
    print(f"  Second reply: {data2['reply'][:150]}...")
    
    # Check if AI recalls the name (should mention "alex" or "chen")
    assert "alex" in reply_lower or "chen" in reply_lower, f"AI did not recall name 'Alex Chen' in reply: {data2['reply']}"
    print(f"  ✓ AI successfully recalled name from previous turn in same session")
    return session_id

@test("GET /api/ai/sessions -> 200, returns array of sessions")
def test_ai_sessions_list(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    resp = requests.get(f"{BASE_URL}/ai/sessions", headers=headers, timeout=30)
    print(f"List AI sessions: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
    
    data = resp.json()
    assert isinstance(data, list), f"Expected array, got {type(data)}"
    print(f"  ✓ Found {len(data)} AI sessions")
    return data

@test("GET /api/ai/sessions/:id -> 200, returns session messages")
def test_ai_session_detail(admin_token, session_id):
    headers = {"Authorization": f"Bearer {admin_token}"}
    resp = requests.get(f"{BASE_URL}/ai/sessions/{session_id}", headers=headers, timeout=30)
    print(f"Get AI session detail: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
    
    data = resp.json()
    assert isinstance(data, list), f"Expected array, got {type(data)}"
    assert len(data) >= 2, f"Expected at least 2 messages (user + assistant), got {len(data)}"
    
    # Verify message structure
    for msg in data:
        assert "role" in msg, f"Message missing role: {msg}"
        assert "text" in msg, f"Message missing text: {msg}"
        assert msg["role"] in ["user", "assistant"], f"Invalid role: {msg['role']}"
    
    print(f"  ✓ Session contains {len(data)} messages")
    return data

@test("POST /api/ai/draft -> 200, returns drafted text")
def test_ai_draft(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    payload = {
        "kind": "security policy",
        "prompt": "Write a brief password policy requiring 12+ characters, MFA, and 90-day rotation."
    }
    resp = requests.post(f"{BASE_URL}/ai/draft", json=payload, headers=headers, timeout=120)
    print(f"AI draft: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
    
    data = resp.json()
    assert "text" in data, "No text in response"
    assert "kind" in data, "No kind in response"
    assert len(data["text"]) > 100, f"Draft text too short: {len(data['text'])} chars"
    print(f"  ✓ AI draft generated: {len(data['text'])} characters")
    print(f"  Draft preview: {data['text'][:150]}...")
    return data

# ============================================================================
# PHASE 3: BUSINESS RESILIENCE
# ============================================================================
@test("GET /api/resilience/summary -> 200, returns summary stats")
def test_resilience_summary(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    resp = requests.get(f"{BASE_URL}/resilience/summary", headers=headers, timeout=30)
    print(f"Resilience summary: {resp.status_code}")
    print(f"Response: {resp.text}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert "processes" in data, "No processes in response"
    assert "tier1" in data, "No tier1 in response"
    assert "plans" in data, "No plans in response"
    assert "exercises" in data, "No exercises in response"
    print(f"  ✓ Summary: {data['processes']} processes, {data['tier1']} tier1, {data['plans']} plans, {data['exercises']} exercises")
    return data

@test("GET /api/resilience/bia -> 200, returns BIA processes with tier and warnings")
def test_bia_list(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    resp = requests.get(f"{BASE_URL}/resilience/bia", headers=headers, timeout=30)
    print(f"List BIA: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert isinstance(data, list), f"Expected array, got {type(data)}"
    assert len(data) >= 6, f"Expected at least 6 seeded BIA processes, got {len(data)}"
    
    # Verify BIA structure
    for bia in data:
        assert "id" in bia, f"BIA missing id: {bia}"
        assert "process" in bia, f"BIA missing process: {bia}"
        assert "tier" in bia, f"BIA missing tier: {bia}"
        assert "impactScore" in bia, f"BIA missing impactScore: {bia}"
        assert "warnings" in bia, f"BIA missing warnings: {bia}"
        assert "rto" in bia, f"BIA missing rto: {bia}"
        assert "mtpd" in bia, f"BIA missing mtpd: {bia}"
    
    print(f"  ✓ Found {len(data)} BIA processes")
    # Check for warnings (rto > mtpd)
    with_warnings = [b for b in data if len(b["warnings"]) > 0]
    print(f"  Processes with warnings: {len(with_warnings)}")
    return data

@test("POST /api/resilience/bia -> 200, creates BIA process with computed tier")
def test_bia_create(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    payload = {
        "process": "TEST_Email marketing platform",
        "department": "Marketing",
        "owner": "Marketing Director",
        "description": "Email campaign management and analytics",
        "dependencies": ["Mailchimp", "Google Analytics"],
        "vendors": ["Mailchimp"],
        "impacts": {"financial": 2, "operational": 3, "legal": 1, "reputational": 2, "customer": 2},
        "mtpd": 48,
        "rto": 24,
        "rpo": 12,
        "minStaff": 1,
        "peak": "Campaign launch days"
    }
    resp = requests.post(f"{BASE_URL}/resilience/bia", json=payload, headers=headers, timeout=30)
    print(f"Create BIA: {resp.status_code}")
    print(f"Response: {resp.text}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert "id" in data, "No id in response"
    assert "tier" in data, "No tier in response"
    assert "impactScore" in data, "No impactScore in response"
    assert data["process"] == "TEST_Email marketing platform", f"Wrong process: {data['process']}"
    print(f"  ✓ BIA created: {data['id']}, tier={data['tier']}, impactScore={data['impactScore']}")
    
    created_bia_ids.append(data["id"])
    return data

@test("POST /api/resilience/bia with rto > mtpd -> 200, includes warning")
def test_bia_create_with_warning(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    payload = {
        "process": "TEST_Internal wiki",
        "department": "IT",
        "owner": "IT Manager",
        "description": "Internal documentation",
        "dependencies": ["Confluence"],
        "vendors": ["Atlassian"],
        "impacts": {"financial": 1, "operational": 2, "legal": 1, "reputational": 1, "customer": 1},
        "mtpd": 24,
        "rto": 48,  # RTO > MTPD should trigger warning
        "rpo": 24,
        "minStaff": 1,
        "peak": "None"
    }
    resp = requests.post(f"{BASE_URL}/resilience/bia", json=payload, headers=headers, timeout=30)
    print(f"Create BIA with warning: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert "warnings" in data, "No warnings in response"
    assert len(data["warnings"]) > 0, "Expected warnings for rto > mtpd"
    assert any("RTO" in w and "maximum tolerable" in w for w in data["warnings"]), f"Expected RTO warning, got: {data['warnings']}"
    print(f"  ✓ BIA created with warning: {data['warnings']}")
    
    created_bia_ids.append(data["id"])
    return data

@test("PUT /api/resilience/bia/:id -> 200, updates BIA and recomputes tier")
def test_bia_update(admin_token, bia_id):
    headers = {"Authorization": f"Bearer {admin_token}"}
    payload = {
        "impacts": {"financial": 4, "operational": 4, "legal": 3, "reputational": 4, "customer": 4},
        "rto": 8
    }
    resp = requests.put(f"{BASE_URL}/resilience/bia/{bia_id}", json=payload, headers=headers, timeout=30)
    print(f"Update BIA: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert data["id"] == bia_id, f"Wrong id: {data['id']}"
    assert "tier" in data, "No tier in response"
    print(f"  ✓ BIA updated: tier={data['tier']}, impactScore={data['impactScore']}")
    return data

@test("Auditor POST /api/resilience/bia -> 403")
def test_bia_auditor_blocked(auditor_token):
    headers = {"Authorization": f"Bearer {auditor_token}"}
    payload = {
        "process": "Unauthorized process",
        "department": "Test",
        "owner": "Test",
        "description": "Test",
        "dependencies": [],
        "vendors": [],
        "impacts": {"financial": 1, "operational": 1, "legal": 1, "reputational": 1, "customer": 1},
        "mtpd": 24,
        "rto": 12,
        "rpo": 6,
        "minStaff": 1,
        "peak": "None"
    }
    resp = requests.post(f"{BASE_URL}/resilience/bia", json=payload, headers=headers, timeout=30)
    print(f"Create BIA as auditor: {resp.status_code}")
    assert resp.status_code == 403, f"Expected 403, got {resp.status_code}"
    print(f"  ✓ Auditor correctly blocked from creating BIA (403)")

@test("GET /api/resilience/plans -> 200, returns plans list")
def test_plans_list(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    resp = requests.get(f"{BASE_URL}/resilience/plans", headers=headers, timeout=30)
    print(f"List plans: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert isinstance(data, list), f"Expected array, got {type(data)}"
    assert len(data) >= 2, f"Expected at least 2 seeded plans, got {len(data)}"
    
    # Verify plan structure
    for plan in data:
        assert "id" in plan, f"Plan missing id: {plan}"
        assert "type" in plan, f"Plan missing type: {plan}"
        assert "title" in plan, f"Plan missing title: {plan}"
        assert "status" in plan, f"Plan missing status: {plan}"
        assert "version" in plan, f"Plan missing version: {plan}"
    
    print(f"  ✓ Found {len(data)} plans")
    return data

@test("POST /api/resilience/plans/ai-draft -> 200, returns AI-drafted plan")
def test_plans_ai_draft(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    payload = {
        "type": "DR",
        "title": "TEST_AI Disaster Recovery Plan",
        "scope": "Production cloud infrastructure",
        "notes": "Focus on database failover and identity recovery"
    }
    resp = requests.post(f"{BASE_URL}/resilience/plans/ai-draft", json=payload, headers=headers, timeout=120)
    print(f"AI draft plan: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
    
    data = resp.json()
    assert "id" in data, "No id in response"
    assert "sections" in data, "No sections in response"
    assert isinstance(data["sections"], list), f"Sections not array: {type(data['sections'])}"
    assert len(data["sections"]) >= 5, f"Expected at least 5 sections, got {len(data['sections'])}"
    
    # Verify section structure
    for section in data["sections"]:
        assert "heading" in section, f"Section missing heading: {section}"
        assert "body" in section, f"Section missing body: {section}"
    
    print(f"  ✓ AI-drafted plan created: {data['id']}, {len(data['sections'])} sections, usedAi={data.get('aiGenerated', False)}")
    created_plan_ids.append(data["id"])
    return data

@test("PUT /api/resilience/plans/:id -> 200, updates plan")
def test_plans_update(admin_token, plan_id):
    headers = {"Authorization": f"Bearer {admin_token}"}
    payload = {
        "status": "In Review",
        "owner": "Updated Owner"
    }
    resp = requests.put(f"{BASE_URL}/resilience/plans/{plan_id}", json=payload, headers=headers, timeout=30)
    print(f"Update plan: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert data["id"] == plan_id, f"Wrong id: {data['id']}"
    assert data["status"] == "In Review", f"Wrong status: {data['status']}"
    print(f"  ✓ Plan updated: status={data['status']}")
    return data

@test("POST /api/resilience/plans/:id/approve -> 200, bumps version")
def test_plans_approve(admin_token, plan_id):
    headers = {"Authorization": f"Bearer {admin_token}"}
    resp = requests.post(f"{BASE_URL}/resilience/plans/{plan_id}/approve", json={}, headers=headers, timeout=30)
    print(f"Approve plan: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert data["id"] == plan_id, f"Wrong id: {data['id']}"
    assert data["status"] == "Approved", f"Wrong status: {data['status']}"
    assert "version" in data, "No version in response"
    # Version should be bumped (e.g., v0.1 -> v1.0)
    assert data["version"].startswith("v"), f"Invalid version format: {data['version']}"
    print(f"  ✓ Plan approved: version={data['version']}, status={data['status']}")
    return data

@test("Auditor POST /api/resilience/plans/ai-draft -> 403")
def test_plans_auditor_blocked(auditor_token):
    headers = {"Authorization": f"Bearer {auditor_token}"}
    payload = {"type": "BCP", "title": "Unauthorized plan"}
    resp = requests.post(f"{BASE_URL}/resilience/plans/ai-draft", json=payload, headers=headers, timeout=30)
    print(f"AI draft plan as auditor: {resp.status_code}")
    assert resp.status_code == 403, f"Expected 403, got {resp.status_code}"
    print(f"  ✓ Auditor correctly blocked from creating plans (403)")

@test("GET /api/resilience/exercises -> 200, returns exercises list")
def test_exercises_list(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    resp = requests.get(f"{BASE_URL}/resilience/exercises", headers=headers, timeout=30)
    print(f"List exercises: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert isinstance(data, list), f"Expected array, got {type(data)}"
    print(f"  ✓ Found {len(data)} exercises")
    return data

@test("POST /api/resilience/exercises with useAi=true -> 200, creates exercise with AI injects")
def test_exercises_create_with_ai(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    payload = {
        "title": "TEST_Ransomware tabletop",
        "scenarioType": "Ransomware attack",
        "planId": "PLN-BCP-01",
        "facilitator": "Test Facilitator",
        "participants": ["Sarah Connor", "Alex Morgan"],
        "scheduledFor": "2026-12-15",
        "useAi": True,
        "difficulty": "Intermediate"
    }
    resp = requests.post(f"{BASE_URL}/resilience/exercises", json=payload, headers=headers, timeout=120)
    print(f"Create exercise with AI: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
    
    data = resp.json()
    assert "id" in data, "No id in response"
    assert "injects" in data, "No injects in response"
    assert isinstance(data["injects"], list), f"Injects not array: {type(data['injects'])}"
    assert len(data["injects"]) >= 3, f"Expected at least 3 injects, got {len(data['injects'])}"
    
    # Verify inject structure
    for inject in data["injects"]:
        assert "id" in inject, f"Inject missing id: {inject}"
        assert "title" in inject, f"Inject missing title: {inject}"
        assert "description" in inject, f"Inject missing description: {inject}"
        assert "expectedActions" in inject, f"Inject missing expectedActions: {inject}"
        assert "rating" in inject, f"Inject missing rating: {inject}"
    
    print(f"  ✓ Exercise created: {data['id']}, {len(data['injects'])} injects, usedAi={data.get('aiGenerated', False)}")
    created_exercise_ids.append(data["id"])
    return data

@test("POST /api/resilience/exercises/:id/start -> 200, starts exercise")
def test_exercises_start(admin_token, exercise_id):
    headers = {"Authorization": f"Bearer {admin_token}"}
    resp = requests.post(f"{BASE_URL}/resilience/exercises/{exercise_id}/start", json={}, headers=headers, timeout=30)
    print(f"Start exercise: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert data["id"] == exercise_id, f"Wrong id: {data['id']}"
    assert data["status"] == "In Progress", f"Wrong status: {data['status']}"
    assert "startedAt" in data, "No startedAt in response"
    print(f"  ✓ Exercise started: status={data['status']}")
    return data

@test("PUT /api/resilience/exercises/:id/injects/:iid with rating and advance -> 200")
def test_exercises_inject_update(admin_token, exercise):
    headers = {"Authorization": f"Bearer {admin_token}"}
    inject_id = exercise["injects"][0]["id"]
    payload = {
        "response": "Team isolated affected hosts within 10 minutes and paged incident commander.",
        "rating": 3,
        "advance": True
    }
    resp = requests.put(f"{BASE_URL}/resilience/exercises/{exercise['id']}/injects/{inject_id}", json=payload, headers=headers, timeout=30)
    print(f"Update inject: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert data["id"] == exercise["id"], f"Wrong id: {data['id']}"
    # Verify inject was updated
    updated_inject = next((i for i in data["injects"] if i["id"] == inject_id), None)
    assert updated_inject is not None, "Inject not found in response"
    assert updated_inject["rating"] == 3, f"Wrong rating: {updated_inject['rating']}"
    assert updated_inject["response"] == payload["response"], f"Wrong response: {updated_inject['response']}"
    print(f"  ✓ Inject updated: rating={updated_inject['rating']}, currentInject={data['currentInject']}")
    return data

@test("POST /api/resilience/exercises/:id/complete -> 200, computes score and AI AAR")
def test_exercises_complete(admin_token, exercise_id):
    headers = {"Authorization": f"Bearer {admin_token}"}
    resp = requests.post(f"{BASE_URL}/resilience/exercises/{exercise_id}/complete", json={}, headers=headers, timeout=120)
    print(f"Complete exercise: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
    
    data = resp.json()
    assert data["id"] == exercise_id, f"Wrong id: {data['id']}"
    assert data["status"] == "Completed", f"Wrong status: {data['status']}"
    assert "score" in data, "No score in response"
    assert isinstance(data["score"], (int, float)), f"Score not numeric: {type(data['score'])}"
    assert "aar" in data, "No aar in response"
    assert len(data["aar"]) > 50, f"AAR too short: {len(data['aar'])} chars"
    print(f"  ✓ Exercise completed: score={data['score']}%, AAR length={len(data['aar'])} chars, usedAi={data.get('usedAi', False)}")
    return data

@test("POST /api/resilience/exercises/:id/findings -> 200, adds finding")
def test_exercises_add_finding(admin_token, exercise_id):
    headers = {"Authorization": f"Bearer {admin_token}"}
    payload = {
        "text": "TEST_Status page update took too long",
        "owner": "Operations Manager",
        "dueDate": "2026-12-31"
    }
    resp = requests.post(f"{BASE_URL}/resilience/exercises/{exercise_id}/findings", json=payload, headers=headers, timeout=30)
    print(f"Add finding: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert "findings" in data, "No findings in response"
    # Find the newly added finding
    new_finding = next((f for f in data["findings"] if f["text"] == payload["text"]), None)
    assert new_finding is not None, "Finding not found in response"
    assert new_finding["status"] == "Open", f"Wrong status: {new_finding['status']}"
    print(f"  ✓ Finding added: {new_finding['text'][:50]}...")
    return new_finding["id"]

@test("PUT /api/resilience/exercises/:id/findings/:fid -> 200, closes finding")
def test_exercises_close_finding(admin_token, exercise_id, finding_id):
    headers = {"Authorization": f"Bearer {admin_token}"}
    payload = {"status": "Closed"}
    resp = requests.put(f"{BASE_URL}/resilience/exercises/{exercise_id}/findings/{finding_id}", json=payload, headers=headers, timeout=30)
    print(f"Close finding: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    # Find the closed finding
    closed_finding = next((f for f in data["findings"] if f["id"] == finding_id), None)
    assert closed_finding is not None, "Finding not found in response"
    assert closed_finding["status"] == "Closed", f"Wrong status: {closed_finding['status']}"
    print(f"  ✓ Finding closed: status={closed_finding['status']}")
    return data

@test("Auditor GET /api/resilience/summary -> 200")
def test_resilience_auditor_read(auditor_token):
    headers = {"Authorization": f"Bearer {auditor_token}"}
    resp = requests.get(f"{BASE_URL}/resilience/summary", headers=headers, timeout=30)
    print(f"Resilience summary as auditor: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    print(f"  ✓ Auditor can read resilience summary (200)")

@test("Auditor DELETE /api/resilience/exercises/:id -> 403")
def test_exercises_auditor_blocked(auditor_token, exercise_id):
    headers = {"Authorization": f"Bearer {auditor_token}"}
    resp = requests.delete(f"{BASE_URL}/resilience/exercises/{exercise_id}", headers=headers, timeout=30)
    print(f"Delete exercise as auditor: {resp.status_code}")
    assert resp.status_code == 403, f"Expected 403, got {resp.status_code}"
    print(f"  ✓ Auditor correctly blocked from deleting exercises (403)")

# ============================================================================
# PHASE 4: TRUST CENTER
# ============================================================================
@test("GET /api/public/trust/acme (no auth) -> 200, restricted docs have no body")
def test_trust_public_get():
    resp = requests.get(f"{BASE_URL}/public/trust/acme", timeout=30)
    print(f"Public trust center: {resp.status_code}")
    print(f"Response length: {len(resp.text)} chars")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert "slug" in data, "No slug in response"
    assert data["slug"] == "acme", f"Wrong slug: {data['slug']}"
    assert "brand" in data, "No brand in response"
    assert "docs" in data, "No docs in response"
    
    # Verify restricted docs have no body
    restricted_docs = [d for d in data["docs"] if d.get("access") == "restricted"]
    assert len(restricted_docs) > 0, "No restricted docs found"
    for doc in restricted_docs:
        assert "body" not in doc or doc["body"] is None, f"Restricted doc {doc['id']} has body exposed"
    
    # Verify public docs have body
    public_docs = [d for d in data["docs"] if d.get("access") == "public"]
    assert len(public_docs) > 0, "No public docs found"
    for doc in public_docs:
        assert "body" in doc and doc["body"], f"Public doc {doc['id']} missing body"
    
    print(f"  ✓ Trust center public view: {len(restricted_docs)} restricted docs (no body), {len(public_docs)} public docs (with body)")
    return data

@test("POST /api/public/trust/acme/request-access with missing fields -> 400")
def test_trust_request_access_validation():
    # Missing email
    payload1 = {"name": "Test User", "company": "Test Corp", "docIds": ["d4"]}
    resp1 = requests.post(f"{BASE_URL}/public/trust/acme/request-access", json=payload1, timeout=30)
    print(f"Request access without email: {resp1.status_code}")
    assert resp1.status_code == 400, f"Expected 400, got {resp1.status_code}"
    
    # Missing docIds
    payload2 = {"name": "Test User", "email": "test@example.com", "company": "Test Corp"}
    resp2 = requests.post(f"{BASE_URL}/public/trust/acme/request-access", json=payload2, timeout=30)
    print(f"Request access without docIds: {resp2.status_code}")
    assert resp2.status_code == 400, f"Expected 400, got {resp2.status_code}"
    
    print(f"  ✓ Request access validation working (400 for missing fields)")

@test("POST /api/public/trust/acme/request-access with valid data -> 200")
def test_trust_request_access_success():
    payload = {
        "name": "TEST_Jordan Smith",
        "email": "jordan.smith@testcorp.example",
        "company": "TEST_TestCorp Inc",
        "reason": "Security review for vendor assessment",
        "docIds": ["d4", "d5"],
        "ndaAccepted": True
    }
    resp = requests.post(f"{BASE_URL}/public/trust/acme/request-access", json=payload, timeout=30)
    print(f"Request access: {resp.status_code}")
    print(f"Response: {resp.text}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert "ok" in data and data["ok"], "Request not successful"
    assert "id" in data, "No id in response"
    assert data["status"] == "pending", f"Wrong status: {data['status']}"
    print(f"  ✓ Access request created: id={data['id']}, status={data['status']}")
    return data["id"]

@test("GET /api/trust (admin) -> 200, shows access request")
def test_trust_admin_get(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    resp = requests.get(f"{BASE_URL}/trust", headers=headers, timeout=30)
    print(f"Trust admin view: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert "center" in data, "No center in response"
    assert "requests" in data, "No requests in response"
    assert "questions" in data, "No questions in response"
    
    # Verify the request we just created is in the list
    requests_list = data["requests"]
    test_request = next((r for r in requests_list if r.get("company", "").startswith("TEST_")), None)
    assert test_request is not None, "Test request not found in admin view"
    print(f"  ✓ Admin view: {len(requests_list)} requests, {len(data['questions'])} questions")
    return data

@test("POST /api/trust/requests/:id/decide with approve -> 200, returns accessToken")
def test_trust_approve_request(admin_token, request_id):
    headers = {"Authorization": f"Bearer {admin_token}"}
    payload = {
        "decision": "approve",
        "docIds": ["d4", "d5"],
        "note": "Approved for vendor assessment"
    }
    resp = requests.post(f"{BASE_URL}/trust/requests/{request_id}/decide", json=payload, headers=headers, timeout=30)
    print(f"Approve request: {resp.status_code}")
    print(f"Response: {resp.text}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert data["status"] == "approved", f"Wrong status: {data['status']}"
    assert "accessToken" in data, "No accessToken in response"
    assert data["accessToken"], "accessToken is empty"
    assert "expiresAt" in data, "No expiresAt in response"
    print(f"  ✓ Request approved: accessToken={data['accessToken'][:20]}..., expiresAt={data['expiresAt']}")
    return data["accessToken"]

@test("GET /api/public/trust/acme/portal/:token -> 200, returns restricted doc with body")
def test_trust_portal_access(access_token):
    resp = requests.get(f"{BASE_URL}/public/trust/acme/portal/{access_token}", timeout=30)
    print(f"Portal access: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert "name" in data, "No name in response"
    assert "company" in data, "No company in response"
    assert "docs" in data, "No docs in response"
    
    # Verify restricted docs now have body
    restricted_docs = [d for d in data["docs"] if d.get("access") == "restricted"]
    assert len(restricted_docs) > 0, "No restricted docs in portal"
    for doc in restricted_docs:
        assert "body" in doc and doc["body"], f"Restricted doc {doc['id']} missing body in portal"
    
    print(f"  ✓ Portal access granted: {len(data['docs'])} docs including {len(restricted_docs)} restricted with body")
    return data

@test("POST /api/trust/requests/:id/revoke -> 200, portal returns 404")
def test_trust_revoke_access(admin_token, request_id, access_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    resp = requests.post(f"{BASE_URL}/trust/requests/{request_id}/revoke", json={}, headers=headers, timeout=30)
    print(f"Revoke access: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert data["status"] == "revoked", f"Wrong status: {data['status']}"
    print(f"  ✓ Access revoked: status={data['status']}")
    
    # Verify portal now returns 404
    resp2 = requests.get(f"{BASE_URL}/public/trust/acme/portal/{access_token}", timeout=30)
    print(f"Portal after revoke: {resp2.status_code}")
    assert resp2.status_code == 404, f"Expected 404 after revoke, got {resp2.status_code}"
    print(f"  ✓ Portal correctly returns 404 after revoke")
    return data

@test("POST /api/public/trust/acme/ask (AI) -> 200, returns answer")
def test_trust_public_ask_ai():
    payload = {
        "question": "Do you encrypt customer data at rest?",
        "sessionId": f"TEST_PUBLIC_{uuid.uuid4()}"
    }
    resp = requests.post(f"{BASE_URL}/public/trust/acme/ask", json=payload, timeout=120)
    print(f"Public AI ask: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
    
    data = resp.json()
    assert "answer" in data, "No answer in response"
    assert len(data["answer"]) > 20, f"Answer too short: {len(data['answer'])} chars"
    print(f"  ✓ AI answer: {data['answer'][:150]}...")
    return data

@test("POST /api/public/trust/acme/questions -> 200, submits question")
def test_trust_public_submit_question():
    payload = {
        "name": "TEST_Alex Johnson",
        "email": "alex.j@example.com",
        "question": "TEST_Do you support SAML SSO for enterprise customers?"
    }
    resp = requests.post(f"{BASE_URL}/public/trust/acme/questions", json=payload, timeout=30)
    print(f"Submit question: {resp.status_code}")
    print(f"Response: {resp.text}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert "ok" in data and data["ok"], "Question not submitted"
    assert "id" in data, "No id in response"
    print(f"  ✓ Question submitted: id={data['id']}")
    return data["id"]

@test("POST /api/trust/questions/:id/answer with publishAsFaq -> 200, adds FAQ")
def test_trust_answer_question(admin_token, question_id):
    headers = {"Authorization": f"Bearer {admin_token}"}
    payload = {
        "answer": "Yes, we support SAML 2.0 and OIDC SSO for all enterprise plans.",
        "publishAsFaq": True
    }
    resp = requests.post(f"{BASE_URL}/trust/questions/{question_id}/answer", json=payload, headers=headers, timeout=30)
    print(f"Answer question: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert "ok" in data and data["ok"], "Answer not saved"
    print(f"  ✓ Question answered and published to FAQ")
    
    # Verify FAQ was added
    resp2 = requests.get(f"{BASE_URL}/public/trust/acme", timeout=30)
    assert resp2.status_code == 200, "Failed to get public trust center"
    trust_data = resp2.json()
    faqs = trust_data.get("faqs", [])
    test_faq = next((f for f in faqs if "SAML" in f.get("a", "")), None)
    assert test_faq is not None, "FAQ not found in public view"
    print(f"  ✓ FAQ added to public trust center")
    return data

@test("PUT /api/trust with status='draft' -> 200, public returns 404")
def test_trust_set_draft(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    payload = {"status": "draft"}
    resp = requests.put(f"{BASE_URL}/trust", json=payload, headers=headers, timeout=30)
    print(f"Set trust center to draft: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert data["center"]["status"] == "draft", f"Wrong status: {data['center']['status']}"
    print(f"  ✓ Trust center set to draft")
    
    # Verify public endpoint returns 404
    resp2 = requests.get(f"{BASE_URL}/public/trust/acme", timeout=30)
    print(f"Public trust center (draft): {resp2.status_code}")
    assert resp2.status_code == 404, f"Expected 404 for draft trust center, got {resp2.status_code}"
    print(f"  ✓ Public endpoint correctly returns 404 for draft trust center")
    return data

@test("PUT /api/trust with status='live' -> 200, restores public access")
def test_trust_set_live(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    payload = {"status": "live"}
    resp = requests.put(f"{BASE_URL}/trust", json=payload, headers=headers, timeout=30)
    print(f"Set trust center to live: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert data["center"]["status"] == "live", f"Wrong status: {data['center']['status']}"
    print(f"  ✓ Trust center set to live")
    
    # Verify public endpoint works again
    resp2 = requests.get(f"{BASE_URL}/public/trust/acme", timeout=30)
    print(f"Public trust center (live): {resp2.status_code}")
    assert resp2.status_code == 200, f"Expected 200 for live trust center, got {resp2.status_code}"
    print(f"  ✓ Public endpoint restored (200)")
    return data

@test("POST /api/trust/items/docs -> 200, creates document")
def test_trust_create_doc(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    payload = {
        "title": "TEST_Security Whitepaper",
        "category": "Whitepaper",
        "access": "public",
        "desc": "Test document for automated testing",
        "body": "This is a test document that should be cleaned up after testing."
    }
    resp = requests.post(f"{BASE_URL}/trust/items/docs", json=payload, headers=headers, timeout=30)
    print(f"Create doc: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert "center" in data, "No center in response"
    # Find the newly created doc
    docs = data["center"].get("docs", [])
    test_doc = next((d for d in docs if d.get("title", "").startswith("TEST_")), None)
    assert test_doc is not None, "Test doc not found in response"
    print(f"  ✓ Document created: {test_doc['id']}, title={test_doc['title']}")
    created_doc_ids.append(test_doc["id"])
    return test_doc["id"]

@test("POST /api/trust/ai-answer -> 200, returns AI-drafted answer")
def test_trust_ai_answer(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    payload = {
        "question": "What is your RTO for production systems?"
    }
    resp = requests.post(f"{BASE_URL}/trust/ai-answer", json=payload, headers=headers, timeout=120)
    print(f"AI answer: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
    
    data = resp.json()
    assert "answer" in data, "No answer in response"
    assert len(data["answer"]) > 20, f"Answer too short: {len(data['answer'])} chars"
    print(f"  ✓ AI answer: {data['answer'][:150]}...")
    return data

@test("Auditor GET /api/trust -> 200")
def test_trust_auditor_read(auditor_token):
    headers = {"Authorization": f"Bearer {auditor_token}"}
    resp = requests.get(f"{BASE_URL}/trust", headers=headers, timeout=30)
    print(f"Trust admin view as auditor: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    print(f"  ✓ Auditor can read trust admin view (200)")

@test("Auditor PUT /api/trust -> 403")
def test_trust_auditor_write_blocked(auditor_token):
    headers = {"Authorization": f"Bearer {auditor_token}"}
    payload = {"status": "draft"}
    resp = requests.put(f"{BASE_URL}/trust", json=payload, headers=headers, timeout=30)
    print(f"Update trust as auditor: {resp.status_code}")
    assert resp.status_code == 403, f"Expected 403, got {resp.status_code}"
    print(f"  ✓ Auditor correctly blocked from updating trust center (403)")

# ============================================================================
# PHASE 5: REGRESSION TESTS
# ============================================================================
@test("REGRESSION: Login admin@scero.com -> 200")
def test_regression_login(admin_token):
    # Already tested in phase 1, just verify token still works
    headers = {"Authorization": f"Bearer {admin_token}"}
    resp = requests.get(f"{BASE_URL}/policies", headers=headers, timeout=30)
    print(f"Get policies with admin token: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    print(f"  ✓ Admin token still valid")

@test("REGRESSION: GET /api/policies -> 200, returns policies")
def test_regression_policies(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    resp = requests.get(f"{BASE_URL}/policies", headers=headers, timeout=30)
    print(f"Get policies: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    data = resp.json()
    assert isinstance(data, list), f"Expected array, got {type(data)}"
    assert len(data) >= 8, f"Expected at least 8 policies, got {len(data)}"
    print(f"  ✓ Policies endpoint working: {len(data)} policies")

@test("REGRESSION: Clause toggle still works")
def test_regression_clause_toggle(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    
    # Get initial state
    resp = requests.get(f"{BASE_URL}/policies/POL-HR-01", headers=headers, timeout=30)
    assert resp.status_code == 200, "Failed to get policy"
    initial = resp.json()
    initial_rate = initial["compliance"]["rate"]
    print(f"Initial compliance: {initial_rate}%")
    
    # Toggle clause off
    resp = requests.post(f"{BASE_URL}/policies/POL-HR-01/clauses/HR-03/toggle", json={"enabled": False}, headers=headers, timeout=30)
    assert resp.status_code == 200, f"Failed to toggle clause: {resp.status_code}"
    toggled = resp.json()
    toggled_rate = toggled["policy"]["compliance"]["rate"]
    print(f"After disabling HR-03: {toggled_rate}%")
    assert toggled_rate < initial_rate, f"Compliance should decrease"
    
    # Toggle clause back on
    resp = requests.post(f"{BASE_URL}/policies/POL-HR-01/clauses/HR-03/toggle", json={"enabled": True}, headers=headers, timeout=30)
    assert resp.status_code == 200, f"Failed to toggle clause: {resp.status_code}"
    restored = resp.json()
    restored_rate = restored["policy"]["compliance"]["rate"]
    print(f"After re-enabling HR-03: {restored_rate}%")
    assert restored_rate == initial_rate, f"Compliance should restore"
    
    print(f"  ✓ Clause toggle still working correctly")

# ============================================================================
# CLEANUP
# ============================================================================
def cleanup(admin_token):
    """Clean up test records"""
    print("\n" + "="*80)
    print("CLEANUP: Removing test records")
    print("="*80)
    headers = {"Authorization": f"Bearer {admin_token}"}
    
    # Delete test BIA processes
    for bia_id in created_bia_ids:
        try:
            resp = requests.delete(f"{BASE_URL}/resilience/bia/{bia_id}", headers=headers, timeout=30)
            print(f"Delete BIA {bia_id}: {resp.status_code}")
        except Exception as e:
            print(f"Failed to delete BIA {bia_id}: {e}")
    
    # Delete test plans
    for plan_id in created_plan_ids:
        try:
            resp = requests.delete(f"{BASE_URL}/resilience/plans/{plan_id}", headers=headers, timeout=30)
            print(f"Delete plan {plan_id}: {resp.status_code}")
        except Exception as e:
            print(f"Failed to delete plan {plan_id}: {e}")
    
    # Delete test exercises
    for exercise_id in created_exercise_ids:
        try:
            resp = requests.delete(f"{BASE_URL}/resilience/exercises/{exercise_id}", headers=headers, timeout=30)
            print(f"Delete exercise {exercise_id}: {resp.status_code}")
        except Exception as e:
            print(f"Failed to delete exercise {exercise_id}: {e}")
    
    # Delete test docs
    for doc_id in created_doc_ids:
        try:
            resp = requests.delete(f"{BASE_URL}/trust/items/docs/{doc_id}", headers=headers, timeout=30)
            print(f"Delete doc {doc_id}: {resp.status_code}")
        except Exception as e:
            print(f"Failed to delete doc {doc_id}: {e}")
    
    # Ensure acme trust center is live
    try:
        payload = {"status": "live"}
        resp = requests.put(f"{BASE_URL}/trust", json=payload, headers=headers, timeout=30)
        print(f"Restore acme trust center to live: {resp.status_code}")
    except Exception as e:
        print(f"Failed to restore trust center: {e}")
    
    print("✓ Cleanup complete")

# ============================================================================
# MAIN TEST RUNNER
# ============================================================================
def main():
    print("\n" + "="*80)
    print("SCERO COMPLIANCE OS - v3.0 BACKEND TEST SUITE")
    print("Testing: Gemini AI Copilot, Business Resilience, Trust Center")
    print("="*80)
    
    # Phase 1: Authentication
    print("\n" + "="*80)
    print("PHASE 1: AUTHENTICATION")
    print("="*80)
    admin_token = test_admin_login()
    auditor_token = test_auditor_login()
    
    if not admin_token or not auditor_token:
        print("\n❌ CRITICAL: Failed to obtain required tokens. Aborting tests.")
        sys.exit(1)
    
    # Phase 2: Gemini AI Copilot
    print("\n" + "="*80)
    print("PHASE 2: GEMINI AI COPILOT")
    print("="*80)
    test_ai_status(admin_token)
    test_ai_chat_empty_message(admin_token)
    session_id = test_ai_chat_multiturn(admin_token)
    test_ai_sessions_list(admin_token)
    if session_id:
        test_ai_session_detail(admin_token, session_id)
    test_ai_draft(admin_token)
    
    # Phase 3: Business Resilience
    print("\n" + "="*80)
    print("PHASE 3: BUSINESS RESILIENCE")
    print("="*80)
    test_resilience_summary(admin_token)
    
    # BIA
    test_bia_list(admin_token)
    bia = test_bia_create(admin_token)
    test_bia_create_with_warning(admin_token)
    if bia:
        test_bia_update(admin_token, bia["id"])
    test_bia_auditor_blocked(auditor_token)
    
    # Plans
    test_plans_list(admin_token)
    plan = test_plans_ai_draft(admin_token)
    if plan:
        test_plans_update(admin_token, plan["id"])
        test_plans_approve(admin_token, plan["id"])
    test_plans_auditor_blocked(auditor_token)
    
    # Exercises
    test_exercises_list(admin_token)
    exercise = test_exercises_create_with_ai(admin_token)
    if exercise:
        test_exercises_start(admin_token, exercise["id"])
        updated_exercise = test_exercises_inject_update(admin_token, exercise)
        if updated_exercise:
            completed = test_exercises_complete(admin_token, exercise["id"])
            if completed:
                finding_id = test_exercises_add_finding(admin_token, exercise["id"])
                if finding_id:
                    test_exercises_close_finding(admin_token, exercise["id"], finding_id)
    
    test_resilience_auditor_read(auditor_token)
    if exercise:
        test_exercises_auditor_blocked(auditor_token, exercise["id"])
    
    # Phase 4: Trust Center
    print("\n" + "="*80)
    print("PHASE 4: TRUST CENTER")
    print("="*80)
    test_trust_public_get()
    test_trust_request_access_validation()
    request_id = test_trust_request_access_success()
    test_trust_admin_get(admin_token)
    
    access_token = None
    if request_id:
        access_token = test_trust_approve_request(admin_token, request_id)
    
    if access_token:
        test_trust_portal_access(access_token)
        test_trust_revoke_access(admin_token, request_id, access_token)
    
    test_trust_public_ask_ai()
    question_id = test_trust_public_submit_question()
    if question_id:
        test_trust_answer_question(admin_token, question_id)
    
    test_trust_set_draft(admin_token)
    test_trust_set_live(admin_token)
    test_trust_create_doc(admin_token)
    test_trust_ai_answer(admin_token)
    
    test_trust_auditor_read(auditor_token)
    test_trust_auditor_write_blocked(auditor_token)
    
    # Phase 5: Regression
    print("\n" + "="*80)
    print("PHASE 5: REGRESSION TESTS")
    print("="*80)
    test_regression_login(admin_token)
    test_regression_policies(admin_token)
    test_regression_clause_toggle(admin_token)
    
    # Cleanup
    cleanup(admin_token)
    
    # Summary
    print("\n" + "="*80)
    print("TEST SUMMARY")
    print("="*80)
    print(f"Total Tests: {total_tests}")
    print(f"Passed: {passed_tests} ✅")
    print(f"Failed: {failed_tests} ❌")
    print(f"Success Rate: {(passed_tests/total_tests*100):.1f}%")
    print("="*80)
    
    if failed_tests > 0:
        print("\n❌ SOME TESTS FAILED")
        sys.exit(1)
    else:
        print("\n✅ ALL TESTS PASSED")
        sys.exit(0)

if __name__ == "__main__":
    main()
