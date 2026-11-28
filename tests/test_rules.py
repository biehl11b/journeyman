"""Tries every allowed and forbidden action against the TradeStart database
as different people, and reports anything that doesn't behave as expected.
Run: python3 test_rules.py  (needs the local test database from run_tests.sh)"""
import json, subprocess, sys, os

SOCK = os.environ.get("PGSOCK", "/tmp/jm-pg/sock")
PSQL = ["psql", "-h", SOCK, "-p", "5499", "-U", "postgres", "-d", "jm", "-tAq", "-v", "ON_ERROR_STOP=1"]

U = {  # fixed ids so the output is readable
    "shopA": "00000000-0000-0000-0000-00000000000a",  # will be verified
    "shopB": "00000000-0000-0000-0000-00000000000b",  # never verified
    "L1": "00000000-0000-0000-0000-000000000001",     # adult learner
    "L2": "00000000-0000-0000-0000-000000000002",     # adult learner who never applies
    "L3": "00000000-0000-0000-0000-000000000003",     # adult learner (gets blocked)
    "admin": "00000000-0000-0000-0000-0000000000ad",  # TradeStart admin (info@coastlinecode.com)
    "fake": "00000000-0000-0000-0000-0000000000fe",   # admin email, but never confirmed
}
EMAILS = {"admin": "info@coastlinecode.com", "fake": "INFO@coastlinecode.com.evil"}
passed, failed = 0, []


def run(who, sql, aal="aal1"):
    """Run sql as `who` (a key in U, 'anon', or None for TradeStart staff)."""
    if who is None:
        script = sql
    elif who == "anon":
        script = f"begin; set local role anon; {sql}; commit;"
    else:
        script = (f"begin; set local role authenticated; "
                  f"select set_config('request.jwt.claim.sub', '{U[who]}', true), "
                  f"set_config('request.jwt.claims', '{json.dumps({'sub': U[who], 'aal': aal})}', true) \\g /dev/null\n"
                  f"{sql}; commit;")
    p = subprocess.run(PSQL, input=script, capture_output=True, text=True)
    return p.returncode == 0, (p.stdout.strip() if p.returncode == 0 else p.stderr.strip().splitlines()[-1])


def check(label, who, sql, expect, aal="aal1"):
    """expect: 'ok', 'fail', or an exact output string (e.g. a row count)."""
    global passed
    ok, out = run(who, sql, aal)
    good = (expect == "ok" and ok) or (expect == "fail" and not ok) or (ok and out == str(expect))
    if good:
        passed += 1
        print(f"  pass  {label}" + (f"   <- {out}" if expect == "fail" else ""))
    else:
        failed.append(label)
        print(f"  FAIL  {label}\n        expected {expect!r}, got {'ok' if ok else 'error'}: {out!r}")


def count(sql):
    return f"with t as ({sql}) select count(*) from t"


def ids(table, where="true"):
    ok, out = run(None, f"select id from {table} where {where} order by created_at")
    return out.split("\n") if out else []


# ---------------------------------------------------------------- setup
run(None, "insert into auth.users(id,email) values " +
    ",".join(f"('{v}','{EMAILS.get(k, k + '@example.com')}')" for k, v in U.items()))

print("\nSign-up and profiles")
check("Learner creates own profile", "L1",
      "insert into profiles(id,role,full_name,town,adult_confirmed) values (auth.uid(),'learner','Marcus T.','Gulfport',true)", "ok")
check("Can't create a profile for someone else", "L3",
      f"insert into profiles(id,role,full_name,town,adult_confirmed) values ('{U['L1']}','learner','X','Y',true)", "fail")
check("Can't sign up without confirming 18+", "L2",
      "insert into profiles(id,role,full_name,town,adult_confirmed) values (auth.uid(),'learner','Devin','Long Beach',false)", "fail")
check("Can't sign up skipping the 18+ question", "L2",
      "insert into profiles(id,role,full_name,town) values (auth.uid(),'learner','Devin','Long Beach')", "fail")
check("Learner who confirms 18+ signs up", "L2",
      "insert into profiles(id,role,full_name,town,adult_confirmed) values (auth.uid(),'learner','Devin','Long Beach',true)", "ok")
check("Shop owner must confirm 18+ too", "shopA",
      "insert into profiles(id,role,full_name,town,adult_confirmed) values (auth.uid(),'shop','Dale','Gulfport',false)", "fail")
check("Shop owner creates profile", "shopA",
      "insert into profiles(id,role,full_name,town,adult_confirmed) values (auth.uid(),'shop','Dale','Gulfport',true)", "ok")
check("Can't un-confirm 18+ later", "L2", "update profiles set adult_confirmed=false where id=auth.uid()", "fail")
run("shopB", "insert into profiles(id,role,full_name,town,adult_confirmed) values (auth.uid(),'shop','Ray','Biloxi',true)")
run("L3", "insert into profiles(id,role,full_name,town,is_veteran,adult_confirmed) values (auth.uid(),'learner','Terrell W.','Gulfport',true,true)")
check("Can't change own role to shop later", "L1", "update profiles set role='shop' where id=auth.uid()", "fail")
check("Learner adds a phone number", "L1",
      count("update profiles set phone='228-555-0142' where id=auth.uid() returning 1"), "1")
check("Can edit own profile details", "L1",
      count("update profiles set town='Biloxi' where id=auth.uid() returning 1"), "1")
run("L1", "update profiles set trades='{hvac}' where id=auth.uid()")
run("L2", "update profiles set trades='{weld}' where id=auth.uid()")

print("\nShops and verification")
check("Can't create a shop already verified", "shopA",
      "insert into shops(owner_id,name,town,verified) values (auth.uid(),'Sound Side Heating & Air','Gulfport',true)", "fail")
check("Shop owner creates shop (unverified)", "shopA",
      "insert into shops(owner_id,name,town) values (auth.uid(),'Sound Side Heating & Air','Gulfport')", "ok")
run("shopB", "insert into shops(owner_id,name,town) values (auth.uid(),'Fly-by-Night Contractors','Biloxi')")
check("Learner can't create a shop", "L1",
      "insert into shops(owner_id,name,town) values (auth.uid(),'Fake Shop','Gulfport')", "fail")
check("Shop can't verify itself", "shopA", "update shops set verified=true where owner_id=auth.uid()", "fail")
check("Unverified shop can't post a job", "shopA",
      "insert into jobs(shop_id,trade,title,town,pay) values (private.my_shop_id(),'hvac','HVAC Helper','Gulfport','$16/hr')", "fail")
check("Learners can't see unverified shops", "L1", count("select 1 from shops"), "0")

run(None, f"update shops set verified=true where owner_id='{U['shopA']}'")  # TradeStart checks the business
print("  (TradeStart verifies Sound Side Heating & Air)")

print("\nJobs")
check("Verified shop posts a job", "shopA",
      "insert into jobs(shop_id,trade,title,town,pay,gi_bill) values (private.my_shop_id(),'hvac','Apprentice HVAC Tech','Gulfport','$16/hr',true)", "ok")
check("Verified shop can post an Automotive job", "shopA",
      count("insert into jobs(shop_id,trade,title,town,pay,is_open) values (private.my_shop_id(),'auto','Lube Tech','Gulfport','$14/hr',false) returning 1"), "1")
check("Made-up trades are refused", "shopA",
      "insert into jobs(shop_id,trade,title,town,pay) values (private.my_shop_id(),'boats','Boat Helper','Gulfport','$14/hr')", "fail")
run(None, "delete from jobs where trade='auto'")
check("Unverified shop still can't post", "shopB",
      "insert into jobs(shop_id,trade,title,town,pay) values (private.my_shop_id(),'weld','Welder','Biloxi','$20/hr')", "fail")
check("Shop can't post a job under another shop", "shopB",
      f"insert into jobs(shop_id,trade,title,town,pay) select id,'weld','Welder','Biloxi','$20/hr' from shops where owner_id='{U['shopA']}'", "fail")
check("Learner sees the open job", "L1", count("select 1 from jobs"), "1")
check("Learner sees the verified shop", "L1", count("select 1 from shops"), "1")
check("Learner can't edit a shop's job", "L1", count("update jobs set pay='$99/hr' returning 1"), "0")
check("Other shop can't edit or delete it", "shopB", count("delete from jobs returning 1"), "0")
check("Signed-out visitor can't read jobs", "anon", "select count(*) from jobs", "fail")
check("Signed-out visitor can't read profiles", "anon", "select count(*) from profiles", "fail")

job = ids("jobs")[0]
print("\nApplications")
check("Adult learner applies", "L1", f"insert into applications(job_id,learner_id) values ('{job}',auth.uid())", "ok")
check("Can't apply twice", "L1", f"insert into applications(job_id,learner_id) values ('{job}',auth.uid())", "fail")
check("Can't apply already 'hired'", "L3", f"insert into applications(job_id,learner_id,status) values ('{job}',auth.uid(),'hired')", "fail")
check("Can't apply as someone else", "L3", f"insert into applications(job_id,learner_id) values ('{job}','{U['L1']}')", "fail")
check("Shop owner can't apply as a learner", "shopB", f"insert into applications(job_id,learner_id) values ('{job}',auth.uid())", "fail")
check("Second adult learner applies", "L3", f"insert into applications(job_id,learner_id) values ('{job}',auth.uid())", "ok")
check("Shop can't apply to jobs", "shopB", f"insert into applications(job_id,learner_id) values ('{job}',auth.uid())", "fail")
check("Learner sees only own application", "L1", count("select 1 from applications"), "1")
check("Shop sees both applications to its job", "shopA", count("select 1 from applications"), "2")
check("Other shop sees none", "shopB", count("select 1 from applications"), "0")
check("Shop that got the application can see the phone", "shopA",
      f"select phone from profiles where id='{U['L1']}'", "228-555-0142")
check("Shop sees profiles of people who applied", "shopA", count("select 1 from profiles where role='learner'"), "2")
check("Shop can't see learners who didn't apply", "shopA", count(f"select 1 from profiles where id='{U['L2']}'"), "0")
check("Other shop can't see the phone", "shopB",
      count(f"select phone from profiles where id='{U['L1']}'"), "0")
check("Other shop sees no learner profiles", "shopB", count("select 1 from profiles where role='learner'"), "0")
check("Learners can't see each other", "L3", count("select 1 from profiles"), "1")
check("Learner can't mark self hired", "L1", "update applications set status='hired' where learner_id=auth.uid()", "fail")
check("Other shop can't touch the application", "shopB", count("update applications set status='declined' returning 1"), "0")
check("Shop invites learner", "shopA", count(f"update applications set status='invited' where learner_id='{U['L1']}' returning 1"), "1")
check("Shop can't set an invalid status", "shopA", f"update applications set status='applied' where learner_id='{U['L1']}'", "fail")
check("Learners can't delete applications (withdraw instead)", "L1", "delete from applications", "fail")

print("\nApprenticeships, hours and skills")
check("Shop can't start apprenticeship before hiring", "shopA",
      f"insert into apprenticeships(shop_id,learner_id,trade) values (private.my_shop_id(),'{U['L1']}','hvac')", "fail")
run("shopA", f"update applications set status='hired' where learner_id='{U['L1']}'")
check("Shop starts apprenticeship after hiring", "shopA",
      f"insert into apprenticeships(shop_id,learner_id,trade,prior_hours) values (private.my_shop_id(),'{U['L1']}','hvac',380)", "ok")
check("Shop can't start one for someone it didn't hire", "shopA",
      f"insert into apprenticeships(shop_id,learner_id,trade) values (private.my_shop_id(),'{U['L3']}','hvac')", "fail")
check("Other shop can't start one", "shopB",
      f"insert into apprenticeships(shop_id,learner_id,trade) values (private.my_shop_id(),'{U['L1']}','hvac')", "fail")
ap = ids("apprenticeships")[0]
check("Learner logs hours (waiting)", "L1",
      f"insert into hour_entries(apprenticeship_id,work_date,hours,description) values ('{ap}',current_date,8,'Service calls with Ray')", "ok")
check("Learner can't log hours already approved", "L1",
      f"insert into hour_entries(apprenticeship_id,work_date,hours,description,status) values ('{ap}',current_date,8,'x','approved')", "fail")
check("Can't log more than 16 hours in a day", "L1",
      f"insert into hour_entries(apprenticeship_id,work_date,hours,description) values ('{ap}',current_date,20,'x')", "fail")
check("Can't log hours in the future", "L1",
      f"insert into hour_entries(apprenticeship_id,work_date,hours,description) values ('{ap}',current_date+10,8,'x')", "fail")
check("Another learner can't log hours here", "L3",
      f"insert into hour_entries(apprenticeship_id,work_date,hours,description) values ('{ap}',current_date,8,'x')", "fail")
check("Learner can't sign off own hours", "L1", "update hour_entries set status='approved'", "fail")
check("Learner fixes a waiting entry", "L1", count("update hour_entries set description='Service calls with Ray, two blower motors' returning 1"), "1")
check("Other learner can't see the hours", "L3", count("select 1 from hour_entries"), "0")
check("Other shop can't see or sign the hours", "shopB", count("update hour_entries set status='approved' returning 1"), "0")
check("Shop can't change the hours logged", "shopA", "update hour_entries set hours=4", "fail")
check("Shop signs off the hours", "shopA", count("update hour_entries set status='approved' returning 1"), "1")
check("Sign-off time is recorded", None, count("select 1 from hour_entries where reviewed_at is not null"), "1")
check("Learner can't change signed-off hours", "L1", "update hour_entries set hours=12", "fail")
check("Learner can't delete signed-off hours", "L1", count("delete from hour_entries returning 1"), "0")
check("Shop adds a skill to the checklist", "shopA",
      f"insert into skills(apprenticeship_id,name) values ('{ap}','Check refrigerant charge with gauges')", "ok")
check("Learner can't add skills", "L1", f"insert into skills(apprenticeship_id,name) values ('{ap}','Expert at everything')", "fail")
check("Learner can't sign off own skills", "L1", count("update skills set signed_off_at=now() returning 1"), "0")
check("Learner sees the checklist", "L1", count("select 1 from skills"), "1")
check("Shop signs off a skill", "shopA", count("update skills set signed_off_at=now(), signed_by='Dale, owner' returning 1"), "1")

print("\nMessages")
check("Learner who picked HVAC got the new HVAC job", "L1", count("select 1 from notifications where kind='job_posted'"), "1")
check("Learner who picked welding didn't", "L2", count("select 1 from notifications"), "0")
check("Shop was told it's verified", "shopA", count("select 1 from notifications where kind='verified'"), "1")
check("Shop got a message for each applicant", "shopA", count("select 1 from notifications where kind='applied'"), "2")
check("Learner was told about the interview", "L1", "select title from notifications where kind='invited'", "Sound Side Heating & Air wants to interview you")
check("Learner was told they're hired", "L1", count("select 1 from notifications where kind='hired'"), "1")
check("Learner was told hours tracking started", "L1", count("select 1 from notifications where kind='tracking'"), "1")
check("Shop was told hours were logged", "shopA", count("select 1 from notifications where kind='hours_logged'"), "1")
check("Learner was told hours were approved", "L1", count("select 1 from notifications where kind='hours_approved'"), "1")
check("No one else can read someone's messages", "L3", count(f"select 1 from notifications where user_id='{U['L1']}'"), "0")
check("Learner marks messages read", "L1", count("update notifications set read_at=now() returning 1"), "5")
check("Can't rewrite a message", "L1", "update notifications set title='x'", "fail")
check("Can't create messages directly", "L1", f"insert into notifications(user_id,kind,title) values ('{U['L3']}','x','Fake message')", "fail")
check("Can't mark someone else's read", "L3", count("update notifications set read_at=now() returning 1"), "0")
check("Learner turns off email copies", "L1", count("update profiles set email_updates=false where id=auth.uid() returning 1"), "1")

print("\nBest time to reach")
check("Learner picks best times and text", "L1", count("update profiles set contact_times='{morning,evening}', contact_method='text' where id=auth.uid() returning 1"), "1")
check("Only real time choices are allowed", "L1", "update profiles set contact_times='{midnight}' where id=auth.uid()", "fail")
check("Only call, text or either", "L1", "update profiles set contact_method='fax' where id=auth.uid()", "fail")
check("Shop sets its best times", "shopA", count("update shops set contact_times='{morning}', contact_method='call' where owner_id=auth.uid() returning 1"), "1")
check("Shop that got the application sees the learner's preference", "shopA", f"select contact_method from profiles where id='{U['L1']}'", "text")
check("Can't change someone else's", "L3", count(f"update profiles set contact_method='call' where id='{U['L1']}' returning 1"), "0")

print("\nFeedback")
check("Learner sends feedback", "L1", "insert into feedback(user_id,kind,message) values (auth.uid(),'idea','Add a map of jobs')", "ok")
check("Can't send feedback as someone else", "L1", f"insert into feedback(user_id,kind,message) values ('{U['L3']}','bug','x x x')", "fail")
check("Nobody can read feedback in the app", "L1", "select count(*) from feedback", "fail")
check("Empty feedback is refused", "L1", "insert into feedback(user_id,kind,message) values (auth.uid(),'bug','')", "fail")
run("L2", "insert into feedback(user_id,kind,message) select auth.uid(),'bug','Spam message' from generate_series(1,10)")
check("No more than 10 an hour from one person", "L2", "insert into feedback(user_id,kind,message) values (auth.uid(),'bug','one more')", "fail")

print("\nTwo-factor login")
run(None, f"insert into auth.mfa_factors(user_id,status) values ('{U['L3']}','verified')")
check("With 2-factor on, password alone can't read their data", "L3", count("select 1 from profiles where id=auth.uid()"), "0")
check("With 2-factor on, password alone can't change data", "L3", count("update profiles set town='X' where id=auth.uid() returning 1"), "0")
check("With 2-factor on, password alone can't delete the account", "L3", "select delete_my_account()", "fail")
check("After the authenticator code, everything works", "L3", count("select 1 from profiles where id=auth.uid()"), "1", aal="aal2")
check("A started-but-unfinished 2-factor setup doesn't lock anyone out", "L2", count("select 1 from profiles where id=auth.uid()"), "1")
run(None, f"insert into auth.mfa_factors(user_id,status) values ('{U['L2']}','unverified')")
check("(still fine with an unverified factor)", "L2", count("select 1 from profiles where id=auth.uid()"), "1")
run(None, f"delete from auth.mfa_factors where user_id='{U['L3']}'")  # L3 turns 2-factor back off

print("\nReports and blocking")
check("Learner reports a job post", "L1", f"insert into reports(reporter_id,job_id,reason,details) values (auth.uid(),'{job}','scam','Asked me to pay for training')", "ok")
check("Can't file a report as someone else", "L1", f"insert into reports(reporter_id,job_id,reason) values ('{U['L3']}','{job}','scam')", "fail")
check("Reporter sees only their own report", "L1", count("select 1 from reports"), "1")
check("Reported shop can't read reports", "shopA", count("select 1 from reports"), "0")
check("Nobody can delete a report", "L1", "delete from reports", "fail")
check("A report has to name a person or a job", "L3", "insert into reports(reporter_id,reason) values (auth.uid(),'other')", "fail")
check("Learner reports the shop owner as a person", "L3", f"insert into reports(reporter_id,target_user_id,reason) values (auth.uid(),'{U['shopA']}','harassment')", "ok")
check("Shop blocks a learner", "shopA", f"insert into blocks(blocker_id,blocked_id) values (auth.uid(),'{U['L3']}')", "ok")
check("Blocked learner's profile is hidden from shop", "shopA", count(f"select 1 from profiles where id='{U['L3']}'"), "0")
check("Blocked learner's application is hidden", "shopA", count(f"select 1 from applications where learner_id='{U['L3']}'"), "0")
check("Blocked learner no longer sees that shop's jobs", "L3", count("select 1 from jobs"), "0")
run("shopA", "insert into jobs(shop_id,trade,title,town,pay) values (private.my_shop_id(),'hvac','Install Helper','Gulfport','$15/hr')")
job2 = ids("jobs", "title='Install Helper'")[0]
check("Blocked learner can't apply to that shop", "L3", f"insert into applications(job_id,learner_id) values ('{job2}',auth.uid())", "fail")
check("Blocked person can't see who blocked them", "L3", count("select 1 from blocks"), "0")
check("Can't block on someone else's behalf", "L3", f"insert into blocks(blocker_id,blocked_id) values ('{U['L1']}','{U['shopA']}')", "fail")
check("Learner withdraws an application", "L3", count("update applications set status='withdrawn' where learner_id=auth.uid() returning 1"), "1")


print("\nTradeStart admin tools")
check("Regular user is not an admin", "L1", "select am_i_admin()", "f")
check("Admin is recognized", "admin", "select am_i_admin()", "t")
check("Look-alike email is not an admin", "fake", "select am_i_admin()", "f")
run(None, f"update auth.users set email='info@coastlinecode.com', email_confirmed_at=null where id='{U['admin']}'")
check("Admin email that was never confirmed is not an admin", "admin", "select am_i_admin()", "f")
run(None, f"update auth.users set email_confirmed_at=now() where id='{U['admin']}'")
check("Regular user can't list shops for review", "L1", "select admin_shops()", "fail")
check("Shop owner can't list shops for review", "shopA", "select admin_shops()", "fail")
check("Admin sees every shop with owner email", "admin",
      "select count(*) from json_array_elements(admin_shops()) e where e->>'owner_email' like '%@example.com'", "2")
check("Waiting shops are listed first", "admin", "select admin_shops()->0->>'status'", "pending")
check("Shop can't verify itself through the admin tools", "shopB",
      "select admin_set_shop_status(private.my_shop_id(), 'verified')", "fail")
check("Shop can't clear its own rejected flag", "shopB", "update shops set rejected=false where owner_id=auth.uid()", "fail")
shopB_id = ids("shops", f"owner_id='{U['shopB']}'")[0]
check("Admin marks a shop as can't verify", "admin",
      f"select admin_set_shop_status('{shopB_id}', 'rejected')", "ok")
check("Rejected shop still can't post", "shopB",
      "insert into jobs(shop_id,trade,title,town,pay) values (private.my_shop_id(),'weld','Welder','Biloxi','$20/hr')", "fail")
check("Rejected shop sees its own status", "shopB", "select rejected from shops where owner_id=auth.uid()", "t")
check("Regular user can't read reports through admin tools", "L3", "select admin_reports()", "fail")
check("Admin sees the report with names", "admin",
      "select e->>'reason' || '/' || (e->>'reporter_name') from json_array_elements(admin_reports()) e where e->>'reason'='scam'", "scam/Marcus T.")
report_id = ids("reports")[0]
check("Admin marks the report reviewed", "admin",
      f"select admin_set_report_status('{report_id}', 'reviewed')", "ok")
check("Report shows as reviewed", None, f"select status from reports where id='{report_id}'", "reviewed")
check("Regular user can't close jobs through admin tools", "L1", f"select admin_close_job('{job}')", "fail")
run("L2", f"insert into applications(job_id,learner_id) values ('{job}',auth.uid())")
check("Admin takes down a reported job", "admin", f"select admin_close_job('{job}')", "ok")
check("Applicant still waiting is told the job closed", "L2", count("select 1 from notifications where kind='job_closed'"), "1")
check("Applicant who withdrew isn't bothered", "L3", count("select 1 from notifications where kind='job_closed'"), "0")
check("Hired learner isn't", "L1", count("select 1 from notifications where kind='job_closed'"), "0")
run(None, f"insert into auth.mfa_factors(user_id,status) values ('{U['admin']}','verified')")
check("Admin with 2-factor needs the code for admin tools", "admin", "select admin_shops()", "fail")
check("Admin with the code gets in", "admin", count("select admin_shops()"), "1", aal="aal2")
run(None, f"delete from auth.mfa_factors where user_id='{U['admin']}'")
check("Taken-down job is closed", None, f"select is_open from jobs where id='{job}'", "f")
shopA_id = ids("shops", f"owner_id='{U['shopA']}'")[0]
check("Un-verifying a shop closes its jobs", "admin",
      f"select admin_set_shop_status('{shopA_id}', 'pending')", "ok")
check("No open jobs left at the un-verified shop", None, "select count(*) from jobs where is_open", "0")
run(None, f"update shops set verified=true where owner_id='{U['shopA']}'")

print("\nDelete my account")
check("Signed-out visitor can't call delete", "anon", "select delete_my_account()", "fail")
check("Learner deletes their account", "L1", "select delete_my_account()", "ok")
check("Their profile is gone", None, count(f"select 1 from profiles where id='{U['L1']}'"), "0")
check("Their applications are gone", None, count(f"select 1 from applications where learner_id='{U['L1']}'"), "0")
check("Their apprenticeship and hours are gone", None, count("select 1 from hour_entries"), "0")
check("Their login is gone", None, count(f"select 1 from auth.users where id='{U['L1']}'"), "0")
check("Everyone else's data is untouched", None, count("select 1 from profiles"), "4")
print("\nTraining program answers")
check("Shop sets its VA program answer", "shopA", "update shops set va_program='interested', college_program='approved' where owner_id=auth.uid()", "ok")
check("Answer is saved", None, f"select va_program||','||college_program from shops where owner_id='{U['shopA']}'", "interested,approved")
check("Only approved / interested / no are allowed", "shopA", "update shops set va_program='maybe' where owner_id=auth.uid()", "fail")
check("Can't change another shop's answer", "shopB", count(f"update shops set va_program='approved' where owner_id='{U['shopA']}' returning 1"), "0")
check("Learners see the college program answer", "L2", count(f"select college_program from shops where owner_id='{U['shopA']}' and college_program='approved'"), "1")
check("Admin list includes the answers", "admin", f"select e->>'va_program' from json_array_elements(admin_shops()) e where e->>'owner_email'='{EMAILS.get('shopA','shopA@example.com')}'", "interested")
check("Still can't mark own shop verified", "shopA", "update shops set verified=true where owner_id=auth.uid()", "fail")

check("Shop owner deletes account, shop and jobs go too", "shopA", "select delete_my_account()", "ok")
check("Shop's jobs are gone", None, count("select 1 from jobs"), "0")
check("A report about the deleted shop stays on record", None, count("select 1 from reports where reason='harassment' and target_user_id is null"), "1")

print("\nWhat the app can call directly")
check("Only 'delete my account' and the admin-checked tools are callable from the app", None,
      "select string_agg(proname, ',' order by proname) from pg_proc where pronamespace='public'::regnamespace",
      "admin_close_job,admin_reports,admin_set_report_status,admin_set_shop_status,admin_shops,am_i_admin,delete_my_account")
check("Signed-out visitor can't reach the helper checks", "anon", "select private.my_shop_id()", "fail")

print(f"\n{passed} passed, {len(failed)} failed")
sys.exit(1 if failed else 0)
