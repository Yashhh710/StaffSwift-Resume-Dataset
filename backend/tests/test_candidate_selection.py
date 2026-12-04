import os
import unittest

os.environ['DATABASE_URL'] = 'sqlite://'
os.environ['JWT_SECRET_KEY'] = 'candidate-selection-test-secret'
os.environ['DEMO_MODE'] = 'true'
os.environ['RATELIMIT_STORAGE_URI'] = 'memory://'

from backend.app import app, db, User, Job, ResumeBatch, Candidate


class CandidateSelectionApiTests(unittest.TestCase):
    def setUp(self):
        app.config.update(TESTING=True)
        self.client = app.test_client()
        with app.app_context():
            db.drop_all()
            db.create_all()
            user = User(name='Test Recruiter', email='recruiter@example.test', password_hash='test')
            db.session.add(user)
            db.session.flush()
            job = Job(user_id=user.id, title='Customer Support')
            db.session.add(job)
            db.session.flush()
            batch = ResumeBatch(user_id=user.id, job_id=job.id, total=1, completed=1)
            db.session.add(batch)
            db.session.flush()
            candidate = Candidate(
                batch_id=batch.id,
                user_id=user.id,
                job_id=job.id,
                name='Candidate One',
                email='candidate@example.test',
                experience_years=3,
                skills=['CRM', 'Communication'],
                match_score=85,
            )
            db.session.add(candidate)
            db.session.commit()
            self.user_id = user.id
            self.job_id = job.id
            self.candidate_id = candidate.id
        response = self.client.post('/api/auth/login', json={'email': 'recruiter@example.test', 'password': 'test'})
        self.assertEqual(response.status_code, 401)
        registration = self.client.post('/api/auth/register', json={
            'name': 'Test Recruiter',
            'email': 'recruiter2@example.test',
            'password': 'password123',
        })
        self.assertIn(registration.status_code, (200, 201))
        self.token = registration.get_json()['access_token']
        self.headers = {'Authorization': f'Bearer {self.token}'}

        with app.app_context():
            recruiter = User.query.filter_by(email='recruiter2@example.test').first()
            job = Job(user_id=recruiter.id, title='Customer Support')
            db.session.add(job)
            db.session.flush()
            batch = ResumeBatch(user_id=recruiter.id, job_id=job.id, total=1, completed=1)
            db.session.add(batch)
            db.session.flush()
            candidate = Candidate(
                batch_id=batch.id,
                user_id=recruiter.id,
                job_id=job.id,
                name='Authorized Candidate',
                experience_years=4,
                skills=['CRM'],
                match_score=90,
            )
            db.session.add(candidate)
            db.session.commit()
            self.candidate_id = candidate.id

    def test_shortlist_duplicate_and_remove(self):
        first = self.client.post('/api/shortlist', headers=self.headers, json={'candidate_ids': [self.candidate_id]})
        second = self.client.post('/api/shortlist', headers=self.headers, json={'candidate_ids': [self.candidate_id]})
        rows = self.client.get('/api/shortlist', headers=self.headers)
        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(len(rows.get_json()), 1)
        removed = self.client.delete('/api/shortlist', headers=self.headers, json={'candidate_ids': [self.candidate_id]})
        self.assertEqual(removed.status_code, 200)
        self.assertEqual(len(self.client.get('/api/shortlist', headers=self.headers).get_json()), 0)

    def test_custom_list_duplicate_membership_and_status_history(self):
        created = self.client.post('/api/candidate-lists', headers=self.headers, json={'name': 'Final Interview', 'description': 'Review next'})
        self.assertEqual(created.status_code, 201)
        list_id = created.get_json()['id']
        first = self.client.post(f'/api/candidate-lists/{list_id}/members', headers=self.headers, json={'candidate_ids': [self.candidate_id]})
        second = self.client.post(f'/api/candidate-lists/{list_id}/members', headers=self.headers, json={'candidate_ids': [self.candidate_id]})
        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.status_code, 200)
        detail = self.client.get(f'/api/candidate-lists/{list_id}', headers=self.headers)
        self.assertEqual(len(detail.get_json()['candidates']), 1)
        status = self.client.post(f'/api/candidates/{self.candidate_id}/status', headers=self.headers, json={'status': 'Interview Scheduled'})
        self.assertEqual(status.status_code, 200)
        history = self.client.get(f'/api/candidates/{self.candidate_id}/status-history', headers=self.headers)
        self.assertGreaterEqual(len(history.get_json()), 1)

    def test_recruiter_isolation_and_invalid_operations(self):
        missing = self.client.post('/api/shortlist', headers=self.headers, json={'candidate_ids': ['missing-candidate']})
        self.assertEqual(missing.status_code, 200)
        self.assertEqual(missing.get_json()['missing_candidate_ids'], ['missing-candidate'])
        invalid_status = self.client.post(f'/api/candidates/{self.candidate_id}/status', headers=self.headers, json={'status': 'Rejected Automatically'})
        self.assertEqual(invalid_status.status_code, 400)
        missing_list = self.client.get('/api/candidate-lists/missing', headers=self.headers)
        self.assertEqual(missing_list.status_code, 404)


if __name__ == '__main__':
    unittest.main()
